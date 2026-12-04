// Rodar após npm install. Não requer chaves, não acessa serviços externos.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {extrairTexto}=require('../services/rag');
test('PDF real é extraído em RAM pelo pdf-parse',async()=>{
  const buffer=fs.readFileSync(path.join(__dirname,'../examples/manual-teste.pdf'));
  const texto=await extrairTexto({originalname:'manual-teste.pdf',mimetype:'application/pdf',buffer});
  assert.match(texto,/BR-726/);
  assert.match(texto,/14h30/);
});
test('rota documento sem JWT retorna 401 mesmo sem conexão Mongo',async()=>{
  const server=require('../server');
  server.listen(0,'127.0.0.1');
  try {
    if(!server.listening)await new Promise((resolve,reject)=>{server.once('listening',resolve);server.once('error',reject);});
    const url=`http://127.0.0.1:${server.address().port}/api/chat/documento`;
    for(const method of ['GET','POST','DELETE']){
      const r=await fetch(url,{method});assert.equal(r.status,401);
    }
  }finally{await new Promise(resolve=>server.close(resolve));}
});
