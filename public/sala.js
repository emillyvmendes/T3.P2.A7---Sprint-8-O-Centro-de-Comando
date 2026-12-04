(() => {
    const token = localStorage.getItem('rec2tri_token');
    if (!token) { location.replace('/'); return; }
    const $ = id => document.getElementById(id);
    const campo = $('texto'), botao = $('enviar');
    const digitadores = new Map();
    let timer, enviando = false;
    function aviso(texto) { $('aviso').textContent = texto; }
    function status(ativo, texto) {
        $('status').classList.toggle('on', ativo);
        $('statusTexto').textContent = texto;
        campo.disabled = !ativo; botao.disabled = !ativo || enviando;
    }
    if (typeof io !== 'function') { status(false, 'Cliente indisponível'); aviso('Execute npm install para instalar o Socket.IO.'); return; }
    const socket = io(location.origin, { path: '/socket.io', transports: ['websocket'], auth: { token }, reconnection: true, timeout: 35000 });
    socket.on('connect', () => { status(true, 'WebSocket conectado'); $('usuario').textContent = 'Logado como: ' + (localStorage.getItem('rec2tri_nome') || 'usuário'); aviso(''); });
    socket.on('disconnect', motivo => {
        status(false, 'Desconectado'); digitadores.clear(); atualizarDigitacao();
        if (motivo === 'io server disconnect') aviso('Sessão encerrada. Volte ao Guardião e faça login novamente.');
        else aviso('Reconectando automaticamente...');
    });
    socket.on('connect_error', erro => {
        status(false, 'Conexão indisponível'); aviso(erro.message || 'Não foi possível conectar.');
        if (/token inválido|expirado/i.test(erro.message)) socket.disconnect();
    });
    socket.on('avisoSala', aviso);
    const ids = new Set();
    socket.on('mensagemRecebida', msg => {
        if (!msg || typeof msg.texto !== 'string' || typeof msg.nome !== 'string' || ids.has(msg.id)) return;
        ids.add(msg.id); if (ids.size > 250) ids.delete(ids.values().next().value);
        $('vazio')?.remove();
        const item = document.createElement('article'); item.className = 'msg' + (msg.tipo === 'bot' ? ' bot' : '');
        const meta = document.createElement('div'); meta.className = 'meta';
        const nome = document.createElement('strong'); nome.textContent = msg.nome;
        const hora = document.createElement('time'); const data = new Date(msg.horario); hora.textContent = Number.isNaN(data.getTime()) ? '' : data.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'});
        const texto = document.createElement('div'); texto.textContent = msg.texto;
        meta.append(nome, hora); item.append(meta, texto); $('mensagens').append(item);
        while ($('mensagens').children.length > 200) $('mensagens').firstElementChild.remove();
        $('mensagens').scrollTop = $('mensagens').scrollHeight;
    });
    function atualizarDigitacao() {
        for (const [id, d] of digitadores) if (Date.now() > d.ate) digitadores.delete(id);
        const nomes = [...new Set([...digitadores.values()].map(d => d.nome))];
        $('digitacao').textContent = nomes.length ? nomes.join(', ') + (nomes.length === 1 ? ' está digitando...' : ' estão digitando...') : '';
    }
    socket.on('digitando', d => {
        if (!d || typeof d.id !== 'string' || typeof d.nome !== 'string') return;
        if (d.ativo) digitadores.set(d.id, {nome:d.nome, ate:Date.now()+3500}); else digitadores.delete(d.id);
        atualizarDigitacao();
    });
    setInterval(atualizarDigitacao, 500);
    let ultima = 0;
    campo.addEventListener('input', () => {
        if (!socket.connected) return;
        if (Date.now() - ultima > 1300) { socket.emit('digitando', true); ultima = Date.now(); }
        clearTimeout(timer); timer = setTimeout(() => { if (socket.connected) socket.emit('digitando', false); }, 1800);
    });
    $('formSala').addEventListener('submit', e => {
        e.preventDefault(); const texto = campo.value.trim(); if (!texto || !socket.connected || enviando) return;
        clearTimeout(timer); socket.emit('digitando', false); enviando = true; botao.disabled = true;
        socket.timeout(10000).emit('novaMensagem', { texto }, (erro, resposta) => {
            enviando = false; botao.disabled = !socket.connected;
            if (erro) return aviso('Não foi possível confirmar o envio. Confira a sala antes de reenviar.');
            if (!resposta?.ok) return aviso(resposta?.erro || 'Mensagem não enviada.');
            if (campo.value.trim() === texto) campo.value = ''; aviso(''); campo.focus();
        });
    });
    window.addEventListener('pagehide', () => socket.disconnect());
    window.addEventListener('pageshow', e => { if(e.persisted && localStorage.getItem('rec2tri_token') === token) socket.connect(); });
    window.addEventListener('storage', e => { if (e.key === 'rec2tri_token' && e.newValue !== token) { socket.disconnect(); location.replace('/'); } });
})();
