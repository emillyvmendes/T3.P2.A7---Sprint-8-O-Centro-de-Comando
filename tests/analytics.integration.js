// Testa autenticação e autorização reais, com banco simulado. Sem segredos reais.
const {test}=require('node:test');const assert=require('node:assert/strict');const express=require('express');const jwt=require('jsonwebtoken');
const Usuario=require('../models/Usuario');const Mensagem=require('../models/Mensagem');const routes=require('../routes/analyticsRoutes');
test('API analytics: 401, 403, admin autorizado e revogação de role',async()=>{
  const segredoAnterior=process.env.JWT_SECRET;process.env.JWT_SECRET='segredo-ficticio-de-teste-apenas';
  const orig={exists:Usuario.exists,countDocuments:Usuario.countDocuments,aggregate:Mensagem.aggregate};let autorizado=true;
  Usuario.exists=async()=>autorizado;Usuario.countDocuments=async()=>2;
  Mensagem.aggregate=async pipeline=>{assert.ok(pipeline[0].$facet.totais[0].$group.tokens.$sum);return [{totais:[{tokens:123,mensagens:3,respostas:1}],dias:[],modalidades:[],horas:[]}];};
  const app=express();app.use('/api/analytics',routes);const s=app.listen(0,'127.0.0.1');
  try{if(!s.listening)await new Promise(r=>s.once('listening',r));const url=`http://127.0.0.1:${s.address().port}/api/analytics/tokens`;
    const token=role=>jwt.sign({id:'a'.repeat(24),nome:'Teste',role},process.env.JWT_SECRET,{expiresIn:'1h'});
    const get=t=>fetch(url,{headers:t?{Authorization:'Bearer '+t}:{}});
    assert.equal((await get()).status,401);assert.equal((await get('invalido')).status,401);assert.equal((await get(token('user'))).status,403);
    const r=await get(token('admin'));assert.equal(r.status,200);assert.equal((await r.json()).totalTokens,123);
    autorizado=false;assert.equal((await get(token('admin'))).status,403);
  }finally{await new Promise(r=>s.close(r));Object.assign(Usuario,{exists:orig.exists,countDocuments:orig.countDocuments});Mensagem.aggregate=orig.aggregate;if(segredoAnterior===undefined)delete process.env.JWT_SECRET;else process.env.JWT_SECRET=segredoAnterior;}
});
