const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');
const { io: client } = require('socket.io-client');
const { configurarSala } = require('../sockets/salaPublica');
const segredo = 'segredo-local-ficticio-exclusivo-de-teste-2026';
const token = (id,nome) => jwt.sign({id,nome},segredo,{expiresIn:'1h'});
function aguardar(s,event){ return new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(new Error('Timeout: '+event)),5000);s.once(event,v=>{clearTimeout(t);resolve(v)});}); }
function enviar(s, texto, nome){return new Promise((resolve,reject)=>s.timeout(5000).emit('novaMensagem',{texto,nome},(e,r)=>e?reject(e):resolve(r)));}
test('Socket real: JWT, broadcast, identidade, bot, digitação e moderação', {timeout:30000}, async () => {
    const server = http.createServer(); const sockets=[]; let chamadas=0;
    const io = configurarSala(server,{segredo:()=>segredo,responder:async()=>{chamadas++;return 'Resposta de teste do bot';}});
    await new Promise(r=>server.listen(0,'127.0.0.1',r)); const url=`http://127.0.0.1:${server.address().port}`;
    const abrir=t=>{const s=client(url,{auth:{token:t},transports:['websocket'],autoConnect:false,reconnection:false});sockets.push(s);return s;};
    try {
        for(const invalido of [undefined,'invalido',jwt.sign({id:'a'.repeat(24),nome:'Teste',exp:1},segredo)]) { const s=abrir(invalido);const erro=aguardar(s,'connect_error');s.connect();assert.match((await erro).message,/Token inválido/);s.disconnect(); }
        const a=abrir(token('a'.repeat(24),'Ana')), b=abrir(token('b'.repeat(24),'Bruno'));const ca=aguardar(a,'connect'),cb=aguardar(b,'connect');a.connect();b.connect();await Promise.all([ca,cb]);
        const ma=aguardar(a,'mensagemRecebida'),mb=aguardar(b,'mensagemRecebida'); assert.equal((await enviar(a,'Olá!','Nome falso')).ok,true); const [ra,rb]=await Promise.all([ma,mb]);assert.deepEqual(ra,rb);assert.equal(rb.nome,'Ana');assert.equal(chamadas,0);
        const typing=aguardar(a,'digitando');b.emit('digitando',true);assert.equal((await typing).nome,'Bruno');const stop=aguardar(a,'digitando');b.emit('digitando',false);assert.equal((await stop).ativo,false);
        const botA=[],botB=[];a.on('mensagemRecebida',m=>botA.push(m));b.on('mensagemRecebida',m=>botB.push(m));
        const botRecebido=new Promise(resolve=>b.on('mensagemRecebida',m=>{if(m.tipo==='bot')resolve(m)}));assert.equal((await enviar(b,'@gemini explique HTTP')).ok,true);assert.equal((await botRecebido).texto,'Resposta de teste do bot');await new Promise(r=>setTimeout(r,100));assert.equal(chamadas,1);assert.equal(botA.filter(m=>m.tipo==='bot').length,1);assert.equal(botB.filter(m=>m.tipo==='bot').length,1);
        await new Promise(r=>setTimeout(r,750));const mod=aguardar(b,'mensagemRecebida');assert.equal((await enviar(a,'Você é idiota')).ok,false);assert.equal((await mod).tipo,'bot');assert.equal(chamadas,1);
    } finally { sockets.forEach(s=>s.disconnect()); await new Promise(r=>io.close(r)); }
});
