const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ler = p => fs.readFileSync(p, 'utf8');
test('Vercel preserva dependências auxiliares do PDF', () => {
  const conf = JSON.parse(ler('vercel.json'));
  assert.match(conf.functions['server.js'].includeFiles, /pdf-parse,pdfjs-dist,@napi-rs\/canvas\*/);
});
test('Sala usa o mesmo token do rec2tri e transporte websocket', () => {
  assert.match(ler('public/app.js'), /tokenKey='rec2tri_token'/);
  assert.match(ler('public/sala.js'), /localStorage\.getItem\('rec2tri_token'\)/);
  assert.match(ler('public/sala.js'), /transports: \['websocket'\]/);
  assert.match(ler('public/index.html'), /href="\/sala.html"/);
});
test('Servidor exporta HTTP com Socket.IO e adaptador MongoDB em produção', () => {
  const s = ler('server.js');
  assert.match(s, /createServer\(app\)/);
  assert.match(s, /configurarSala\(server,/);
  assert.match(s, /io\.adapter\(createAdapter\(eventos,/);
  assert.match(s, /module\.exports = server/);
  assert.match(s, /rec2tri_sprint7_socket_eventos/);
  assert.match(ler('index.js'), /require\('\.\/server'\)/);
});
