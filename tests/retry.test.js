const test = require('node:test');
const assert = require('node:assert/strict');
const { gerarComTentativas } = require('../services/geminiRetry');
test('Gemini recupera após dois 503 com espera progressiva', async () => {
  let chamadas=0; const esperas=[];
  const model={generateContent:async entrada=>{ assert.equal(entrada,'pergunta'); if(++chamadas<3) throw Object.assign(new Error(),{status:503}); return 'ok'; }};
  assert.equal(await gerarComTentativas(model,'pergunta',async ms=>esperas.push(ms)),'ok');
  assert.equal(chamadas,3);assert.deepEqual(esperas,[2000,4000]);
});
test('503 persistente encerra após três chamadas', async () => {
  let chamadas=0;
  await assert.rejects(gerarComTentativas({generateContent:async()=>{chamadas++;throw Object.assign(new Error(),{status:503});}},'teste',async()=>{}),{status:503});
  assert.equal(chamadas,3);
});
test('erro 400 não é repetido', async () => {
  let chamadas=0;
  await assert.rejects(gerarComTentativas({generateContent:async()=>{chamadas++;throw Object.assign(new Error(),{status:400});}},'teste',async()=>assert.fail()),{status:400});
  assert.equal(chamadas,1);
});
