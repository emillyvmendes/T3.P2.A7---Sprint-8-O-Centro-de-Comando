const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validarMensagem, analisarMensagem } = require('../services/salaRegras');
test('Mensagem comum não invoca o bot', () => assert.equal(analisarMensagem('Olá, pessoal!'), null));
test('Menções invocam o bot sem distinguir maiúsculas', () => { for(const m of ['@gemini explique HTTP','Oi @GEMINI','@bot ajuda']) assert.equal(analisarMensagem(m),'invocacao'); });
test('Não confunde nome de e-mail ou prefixo com menção', () => { assert.equal(analisarMensagem('a@gemini.com'),null); assert.equal(analisarMensagem('@geminiano'),null); });
test('Moderação básica detecta insulto', () => assert.equal(analisarMensagem('Você é idiota'), 'moderacao'));
test('Validação limita tamanho e rejeita tipos incorretos', () => { for(const v of ['', ' ', null, {}, 'x'.repeat(1001)]) assert.equal(validarMensagem(v),null); assert.equal(validarMensagem(' olá '),'olá'); });
