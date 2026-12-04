const { createHash } = require('node:crypto');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const DocumentoSessao = require('../models/DocumentoSessao');
const { DocumentoErro, validarPergunta, extrairTexto, instrucoes, criarPrompt, validarResposta } = require('../services/rag');
const { contarTokens, registrarMetricas } = require('../services/telemetria');
const { gerarComTentativas } = require('../services/geminiRetry');
function chave(req) {
    // Vincula o texto ao usuário e ao token desta sessão, sem guardar o token original.
    return { usuarioId: req.usuario.id, sessao: createHash('sha256').update(req.headers.authorization.replace(/^Bearer\s+/i, '')).digest('hex') };
}
function ativo(req) { return { ...chave(req), expiraEm: { $gt: new Date() } }; }
async function consultar(req, res) {
    res.set('Cache-Control', 'no-store');
    try {
        const pergunta = validarPergunta(req.body?.pergunta);
        let texto, nome;
        if (req.file) {
            texto = await extrairTexto(req.file);
            nome = req.file.originalname.replace(/[\\/\x00-\x1f]/g, '_').slice(0, 180);
            if (req.body.manter === 'true') {
                const expiraEm = new Date(Math.min(Number(req.usuario.exp) * 1000 || Date.now() + 86400000, Date.now() + 86400000));
                await DocumentoSessao.findOneAndUpdate(chave(req), { $set: { nome, texto, expiraEm } }, { upsert: true, runValidators: true });
            } else {
                await DocumentoSessao.deleteOne(chave(req));
            }
        } else {
            const doc = await DocumentoSessao.findOne(ativo(req)).select('+texto').lean();
            if (!doc) throw new DocumentoErro('Anexe um documento PDF ou TXT para consultar.');
            texto = doc.texto; nome = doc.nome;
        }
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
        const model = genAI.getGenerativeModel({
            model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
            systemInstruction: instrucoes,
            generationConfig: { temperature: 0.1, responseMimeType: 'application/json', responseSchema: { type: 'OBJECT', properties: { resposta: { type: 'STRING' }, evidencias: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['resposta', 'evidencias'] } }
        });
        const result = await gerarComTentativas(model, criarPrompt(texto, pergunta));
        await registrarMetricas(req.usuario.id, "documento", contarTokens(result.response.usageMetadata?.totalTokenCount));
        const resposta = validarResposta(result.response.text(), texto);
        const persistido = Boolean(await DocumentoSessao.exists(ativo(req)));
        return res.json({ sucesso: true, ...resposta, documento: nome, persistido });
    } catch (erro) {
        if (erro instanceof DocumentoErro) return res.status(erro.status).json({ erro: erro.message });
        console.error('Erro RAG:', erro.status || erro.name);
        return res.status([429,503].includes(Number(erro.status)) ? Number(erro.status) : 500).json({ erro: 'Não foi possível consultar o documento agora. Tente novamente.' });
    }
}
async function status(req, res) {
    res.set('Cache-Control', 'no-store');
    const doc = await DocumentoSessao.findOne(ativo(req)).select('nome -_id').lean();
    res.json({ sucesso: true, documento: doc?.nome || null });
}
async function remover(req, res) {
    res.set('Cache-Control', 'no-store');
    await DocumentoSessao.deleteOne(chave(req));
    res.json({ sucesso: true });
}
module.exports = { consultar, status, remover };
