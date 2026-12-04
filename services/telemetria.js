// Nenhuma estimativa é inventada: somente contagens válidas informadas pelo Gemini.
function contarTokens(valor) {
    return Number.isSafeInteger(valor) && valor >= 0 ? valor : 0;
}
let notificador = async () => {};
function configurarNotificador(fn) { notificador = fn; }
async function notificarAnalytics(quantidade) {
    try { await notificador(contarTokens(quantidade)); }
    catch (erro) { console.error('Notificação analytics:', erro.name); }
}
// Não guarda conteúdo de documentos, perguntas ou conversas públicas nas métricas.
async function registrarMetrica(usuarioId, modalidade, role, quantidade) {
    const Mensagem = require('../models/Mensagem');
    const tokensGastos = role === 'model' ? contarTokens(quantidade) : 0;
    await Mensagem.create({ usuarioId, modalidade, role, tokensGastos, somenteMetrica:true, conteudo:'[registro de atividade]' });
    await notificarAnalytics(tokensGastos);
}
async function registrarMetricas(usuarioId, modalidade, quantidade) {
    const Mensagem = require('../models/Mensagem');
    const tokensGastos = contarTokens(quantidade);
    await Mensagem.insertMany([
        {usuarioId, modalidade, role:'user', somenteMetrica:true, conteudo:'[registro de atividade]'},
        {usuarioId, modalidade, role:'model', tokensGastos, somenteMetrica:true, conteudo:'[registro de atividade]'}
    ]);
    await notificarAnalytics(tokensGastos);
}
module.exports = { contarTokens, configurarNotificador, notificarAnalytics, registrarMetrica, registrarMetricas };
