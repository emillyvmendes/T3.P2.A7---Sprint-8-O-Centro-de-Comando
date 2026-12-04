const LIMITE_MENSAGEM = 1000;
function validarMensagem(valor) {
    if (typeof valor !== 'string' || !valor.trim() || valor.trim().length > LIMITE_MENSAGEM) return null;
    return valor.trim();
}
function analisarMensagem(texto) {
    const normal = texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    if (/\b(?:idiota|imbecil|otario|babaca|merda|porra|caralho|puta|foda)\b/u.test(normal)) return 'moderacao';
    if (/(?:^|[^\w])@(?:gemini|bot)\b/i.test(texto)) return 'invocacao';
    return null;
}
module.exports = { LIMITE_MENSAGEM, validarMensagem, analisarMensagem };
