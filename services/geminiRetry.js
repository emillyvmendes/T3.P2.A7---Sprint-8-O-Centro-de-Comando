// Repete somente a requisição à IA; não repete efeitos das ferramentas.
async function gerarComTentativas(model, entrada, esperar = ms => new Promise(r => setTimeout(r, ms))) {
  for (let tentativa = 1; tentativa <= 3; tentativa++) {
    try { return await model.generateContent(entrada); }
    catch (erro) {
      if (Number(erro.status) !== 503 || tentativa === 3) throw erro;
      console.log(`Gemini indisponível. Tentativa ${tentativa}/3.`);
      await esperar(2000 * 2 ** (tentativa - 1));
    }
  }
}
module.exports = { gerarComTentativas };
