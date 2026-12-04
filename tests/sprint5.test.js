const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {criarHealthCheck}=require('../health');
const {validarImagem,configCloudinary,buscarClimaTempoReal,subirImagem}=require('../services/integracoes');
function response(){return {set(){},status(n){this.code=n;return this;},json(d){this.body=d;return this;}};}
test('health conectado executa ping e retorna 200',async()=>{let ping=false;const r=response();await criarHealthCheck({readyState:1,db:{command:async x=>{assert.equal(x.ping,1);ping=true;}}})({},r);assert.equal(r.code,200);assert.equal(r.body.bancoDeDados,'conectado');assert.ok(ping);assert.ok(Date.parse(r.body.timestamp));});
test('health desconectado retorna 503',async()=>{const r=response();await criarHealthCheck({readyState:0})({},r);assert.equal(r.code,503);});
test('health falha no ping retorna 503',async()=>{const r=response();await criarHealthCheck({readyState:1,db:{command:async()=>{throw Error();}}})({},r);assert.equal(r.code,503);});
test('imagem PNG reconhecida',()=>{const data=Buffer.from([137,80,78,71,13,10,26,10]).toString('base64');assert.equal(validarImagem({mime:'image/png',data}).data,data);});
test('imagem com tipo incompatível é recusada',()=>assert.throws(()=>validarImagem({mime:'image/jpeg',data:'AAAA'})));
test('imagem SVG é recusada',()=>assert.throws(()=>validarImagem({mime:'image/svg+xml',data:'AAAA'})));
test('Cloudinary aceita variáveis individuais',()=>assert.deepEqual(configCloudinary({CLOUDINARY_CLOUD_NAME:'demo',CLOUDINARY_API_KEY:'key',CLOUDINARY_API_SECRET:'secret'}),{cloud:'demo',key:'key',secret:'secret'}));
test('Cloudinary aceita URL alternativa',()=>assert.deepEqual(configCloudinary({CLOUDINARY_URL:'cloudinary://key:secret@demo'}),{cloud:'demo',key:'key',secret:'secret'}));
test('clima usa API e unidades métricas (simulado)',async()=>{process.env.WEATHER_API_KEY='fake';const d=await buscarClimaTempoReal('Tokyo',async url=>{assert.equal(new URL(url).searchParams.get('units'),'metric');return {ok:true,json:async()=>({name:'Tokyo',main:{temp:15},weather:[{description:'céu limpo'}]})};});assert.equal(d.temperaturaC,15);delete process.env.WEATHER_API_KEY;});
test('clima indisponível sem credencial',async()=>assert.ok((await buscarClimaTempoReal('Tokyo')).erro));
test('histórico e limpeza restritos ao usuário (inspeção)',()=>{const s=fs.readFileSync('controllers/chatController.js','utf8');assert.match(s,/Mensagem\.find\(\{usuarioId:req\.usuario\.id,somenteMetrica:/);assert.match(s,/Mensagem\.updateMany\(\{usuarioId:req\.usuario\.id,somenteMetrica:/);assert.match(s,/\$unset:\{imagemUrl:1\}/);});
test('rotas de chat protegidas (inspeção)',()=>{const s=fs.readFileSync('routes/chatRoutes.js','utf8');for(const r of ['/enviar','/historico','/limpar','/ranking'])assert.ok(s.split('\n').some(l=>l.includes(r)&&l.includes('autenticarToken')));});
test('health público e antes da autenticação (inspeção)',()=>{const s=fs.readFileSync('server.js','utf8');assert.ok(s.indexOf("app.get('/api/health'")<s.indexOf("app.use('/api/chat/documento',"));});
