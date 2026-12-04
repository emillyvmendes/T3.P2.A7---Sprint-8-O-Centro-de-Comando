const { contarTokens, notificarAnalytics } = require('../services/telemetria');
const { gerarComTentativas } = require('../services/geminiRetry');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Mensagem = require('../models/Mensagem');
const Jogador = require('../models/Jogador');
const { validarImagem, subirImagem, buscarClimaTempoReal } = require('../services/integracoes');
const tools = [{ functionDeclarations: [
  { name:'adicionarXP', description:'Pontua o jogador atual por acerto (50) ou desistência (-10) de charada.', parameters:{ type:'OBJECT', properties:{quantidade:{type:'NUMBER'}}, required:['quantidade'] } },
  { name:'buscarClimaTempoReal', description:'Consulta clima e temperatura atual de uma cidade.', parameters:{ type:'OBJECT', properties:{cidade:{type:'STRING'}}, required:['cidade'] } }
] }];
const instrucoes = 'Você é o Guardião Tech, assistente de tecnologia. Converse em português. Proponha charadas quando solicitado, use adicionarXP apenas por acertos (50) ou desistência (-10). Para clima atual, obrigatoriamente use buscarClimaTempoReal e não invente dados. Se o usuário informar seu nome ou preferências, lembre-se com base no histórico. Para imagens, descreva apenas o que consegue observar.';
async function adicionarXP(usuario, quantidade) {
  if (![50,-10].includes(quantidade)) return {erro:'Quantidade inválida.'};
  const jogador = await Jogador.findOneAndUpdate({ usuarioId:usuario.id }, [{$set:{ nome:{$literal:usuario.nome}, xp:{$max:[0,{$add:[{$ifNull:['$xp',0]},quantidade]}]}, dataCriacao:{$ifNull:['$dataCriacao',new Date()]} }}], {upsert:true,new:true,updatePipeline:true});
  return { sucesso:true,xp:jogador.xp };
}
async function gerarResposta(model, contents, usuario, funcoes = {adicionarXP, buscarClimaTempoReal}, aoConsumir = () => {}) {
  for (let i=0;i<5;i++) {
    const result = await gerarComTentativas(model,{contents});
    aoConsumir(contarTokens(result.response.usageMetadata?.totalTokenCount));
    const content = result.response.candidates?.[0]?.content;
    if (!content) throw new Error('Resposta vazia');
    const calls = (content.parts || []).filter(p=>p.functionCall).map(p=>p.functionCall);
    if (!calls.length) {
      const resposta = (content.parts || []).filter(p=>!p.thought && typeof p.text==='string').map(p=>p.text).join('').trim();
      if (!resposta) throw new Error('Resposta vazia');
      return resposta;
    }
    const parts = [];
    for (const call of calls) {
      let response;
      if (call.name==='buscarClimaTempoReal') {
        console.log('OpenWeatherMap: consultando clima...');
        response=await funcoes.buscarClimaTempoReal(call.args?.cidade);
        console.log('OpenWeatherMap: consulta concluída.');
      }
      else if (call.name==='adicionarXP') response=await funcoes.adicionarXP(usuario,Number(call.args?.quantidade));
      else response={erro:'Função desconhecida.'};
      parts.push({functionResponse:{name:call.name,...(call.id?{id:call.id}:{}),response}});
    }
    // Preserva thoughtSignature e IDs de chamadas nos modelos Gemini recentes.
    contents.push({...content,role:'model'},{role:'user',parts});
  }
  throw new Error('Limite de chamadas de função');
}
async function enviarMensagem(req,res) {
  const {texto,imagem} = req.body || {};
  if (typeof texto!=='string' || !texto.trim() || texto.length>4000) return res.status(400).json({erro:'Digite uma mensagem de até 4.000 caracteres.'});
  let arquivo;
  if (imagem) { try { arquivo=validarImagem(imagem); } catch(e) { return res.status(400).json({erro:e.message}); } }
  try {
    const usuarioId=req.usuario.id;
    const mensagens=await Mensagem.find({usuarioId,somenteMetrica:{$ne:true}}).sort({dataCriacao:-1,_id:-1}).limit(20).lean();
    mensagens.reverse();
    while(mensagens.length && mensagens[0].role!=='user') mensagens.shift();
    const contents=mensagens.map(m=>({role:m.role,parts:[{text:m.conteudo}]}));
    const parts=[{text:texto.trim()}];
    if(arquivo) parts.push({inlineData:{mimeType:arquivo.mime,data:arquivo.data}});
    contents.push({role:'user',parts});
    const genAI=new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
    const model=genAI.getGenerativeModel({model:process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',systemInstruction:instrucoes,...(arquivo ? {} : {tools})});
    console.log('Gemini: processando mensagem...');
    let tokensGastos = 0;
    const resposta=await gerarResposta(model,arquivo ? [{role:'user',parts}] : contents,req.usuario,undefined, quantidade => { tokensGastos += quantidade; });
    console.log('Gemini: resposta recebida.');
    let imagemUrl;
    if (arquivo) {
      console.log('Cloudinary: enviando imagem...');
      imagemUrl=await subirImagem(arquivo);
      console.log('Cloudinary: upload concluído.');
    }
    const modalidade = arquivo ? 'imagem' : 'chat';
    await Mensagem.insertMany([{usuarioId,role:'user',conteudo:texto.trim(),imagemUrl,modalidade},{usuarioId,role:'model',conteudo:resposta,modalidade,tokensGastos}]);
    await notificarAnalytics(tokensGastos);
    return res.json({resposta,imagemUrl});
  } catch(e) { console.error('Chat:',e.status || e.name); if(Number(e.status)===503) return res.status(503).json({erro:'O Gemini está temporariamente indisponível. Tente novamente.'}); if(Number(e.status)===429) return res.status(429).json({erro:'Limite de solicitações da IA atingido.'}); return res.status(502).json({erro:'Não foi possível processar a mensagem. Confira as integrações e tente novamente.'}); }
}
async function listarHistorico(req,res) {
  const mensagens=await Mensagem.find({usuarioId:req.usuario.id,somenteMetrica:{$ne:true}}).sort({dataCriacao:-1,_id:-1}).limit(100).lean();
  return res.json(mensagens.reverse());
}
async function limparHistorico(req,res) {
  // Apaga o conteúdo, preservando apenas métricas históricas (sem texto ou URL).
  await Mensagem.updateMany({usuarioId:req.usuario.id,somenteMetrica:{$ne:true}}, {$set:{somenteMetrica:true,conteudo:"[conteúdo removido]"},$unset:{imagemUrl:1}});
  return res.json({mensagem:'Histórico apagado com sucesso!'});
}
async function obterRanking(req,res) {
  return res.json(await Jogador.find().sort({xp:-1}).limit(10).select('nome xp -_id').lean());
}
module.exports={enviarMensagem,listarHistorico,limparHistorico,obterRanking,gerarResposta};
