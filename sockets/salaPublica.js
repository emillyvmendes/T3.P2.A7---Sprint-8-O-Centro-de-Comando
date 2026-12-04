const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('node:crypto');
const { validarMensagem, analisarMensagem } = require('../services/salaRegras');
const { responderSala } = require('../services/salaGemini');

function configurarSala(server, { preparar = async () => {}, segredo = () => process.env.JWT_SECRET, responder = responderSala, verificarAdmin = async () => false, registrarSala = async () => {} } = {}) {
    const io = new Server(server, {
        path: '/socket.io', transports: ['websocket'], maxHttpBufferSize: 8192,
        serveClient: false,
        // O navegador usa a mesma origem. JWT também é obrigatório para clientes não navegador.
        allowRequest: async (req, done) => {
            const origin = req.headers.origin;
            try {
                if (origin) {
                    const host = new URL(origin).host;
                    if (host !== req.headers.host && host !== req.headers['x-forwarded-host']) return done(null, false);
                }
            } catch { return done(null, false); }
            // O adaptador deve existir antes de criar o socket da namespace.
            try { await preparar(io); done(null, true); }
            catch (erro) { console.error('Falha ao preparar sala:', erro.name); done('Sala temporariamente indisponível.', false); }
        }
    });
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth?.token;
            if (typeof token !== 'string' || token.length > 4096) throw new Error('token');
            const user = jwt.verify(token, segredo(), { algorithms: ['HS256'] });
            if (!/^[a-f0-9]{24}$/i.test(user.id || '') || typeof user.nome !== 'string' || !user.nome.trim() || !Number.isFinite(user.exp)) throw new Error('token');
            socket.data.usuario = { id: user.id, nome: user.nome.trim().slice(0, 80), exp: user.exp, role: user.role };
            if (socket.handshake.auth?.painel === true) {
                if (user.role !== "admin" || !await verificarAdmin(user.id)) return next(new Error("Acesso administrativo negado."));
                socket.data.painel = true;
            }
        } catch { return next(new Error('Token inválido ou expirado.')); }
        next();
    });
    const mensagem = (nome, texto, tipo = 'usuario') => ({ id: randomUUID(), nome, texto, tipo, horario: new Date().toISOString() });
    const bot = texto => io.emit('mensagemRecebida', mensagem('🤖 Moderador Gemini', texto, 'bot'));
    const limites = new Map();
    const limpeza = setInterval(() => { for (const [id, v] of limites) if (!v.ocupado && Date.now() - v.ultimo > 60000) limites.delete(id); }, 60000);
    limpeza.unref();
    io.on('connection', socket => {
        const usuario = socket.data.usuario;
        const valido = () => Date.now() < usuario.exp * 1000;
        const expiracao = setTimeout(() => socket.disconnect(true), Math.min(2147483647, Math.max(0, usuario.exp * 1000 - Date.now())));
        expiracao.unref();
        console.log('Socket conectado:', socket.id);
        if (socket.data.painel) {
            socket.join('administradores');
            const verificar = setInterval(async () => {
                try { if (!valido() || !await verificarAdmin(usuario.id)) socket.disconnect(true); }
                catch { socket.disconnect(true); }
            }, 15000);
            verificar.unref();
            socket.on('disconnect', () => { clearInterval(verificar); clearTimeout(expiracao); });
            return;
        }
        let ultimaDigitacao = 0;
        let digitando = false;
        function pararDigitacao() {
            if (!digitando) return;
            digitando = false;
            socket.broadcast.emit('digitando', { id: socket.id, nome: usuario.nome, ativo: false });
        }
        socket.on('digitando', ativo => {
            if (!valido()) return socket.disconnect(true);
            if (ativo !== true) return pararDigitacao();
            if (Date.now() - ultimaDigitacao < 1200) return;
            ultimaDigitacao = Date.now(); digitando = true;
            socket.broadcast.emit('digitando', { id: socket.id, nome: usuario.nome, ativo: true });
        });
        socket.on('novaMensagem', async (dados, callback) => {
            const ack = typeof callback === 'function' ? callback : () => {};
            if (!valido()) { ack({ ok: false, erro: 'Sessão expirada.' }); return socket.disconnect(true); }
            const texto = validarMensagem(dados?.texto);
            if (!texto) return ack({ ok: false, erro: 'Digite até 1.000 caracteres.' });
            const agora = Date.now();
            const estado = limites.get(usuario.id) || { ultimo: 0, ultimoBot: 0, ocupado: false };
            if (agora - estado.ultimo < 700) return ack({ ok: false, erro: 'Envie mensagens mais devagar.' });
            estado.ultimo = agora; limites.set(usuario.id, estado);
            pararDigitacao();
            const acao = analisarMensagem(texto);
            // Não repassa insultos detectados. O aviso público não repete a ofensa.
            if (acao === 'moderacao') {
                bot('Vamos manter o respeito na sala. Reformule sua mensagem, por favor.');
                return ack({ ok: false, erro: 'Mensagem bloqueada pelo moderador.' });
            }
            io.emit('mensagemRecebida', mensagem(usuario.nome, texto));
            ack({ ok: true });
            try { await registrarSala(usuario.id, 'user', 0); } catch (erro) { console.error('Métrica sala:', erro.name); }
            if (acao !== 'invocacao') return;
            if (estado.ocupado || agora - estado.ultimoBot < 5000) {
                return socket.emit('avisoSala', 'Aguarde alguns segundos antes de chamar o Gemini novamente.');
            }
            estado.ultimoBot = agora; estado.ocupado = true;
            try {
                const resposta = await responder(texto);
                const textoBot = typeof resposta === 'string' ? resposta : resposta?.texto;
                bot(textoBot || 'Não consegui formular uma resposta agora.');
                try { await registrarSala(usuario.id, 'model', resposta?.tokensGastos || 0); } catch (erro) { console.error('Métrica sala:', erro.name); }
            } catch (erro) {
                console.error('Moderador Gemini:', erro.status || erro.name);
                bot('O Gemini está temporariamente indisponível. Tente novamente mais tarde.');
            } finally { estado.ocupado = false; }
        });
        socket.on('disconnect', () => {
            clearTimeout(expiracao); pararDigitacao();
            console.log('Socket desconectado:', socket.id);
        });
    });
    server.on('close', () => clearInterval(limpeza));
    return io;
}
module.exports = { configurarSala };
