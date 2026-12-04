const router = require('express').Router();
const autenticarToken = require('../middlewares/authMiddleware');
const apenasAdmin = require('../middlewares/apenasAdmin');
const Mensagem = require('../models/Mensagem');
const Usuario = require('../models/Usuario');
const timezone = 'America/Sao_Paulo';
async function obterAnalytics(req, res) {
    res.set('Cache-Control','no-store');
    const inicio = new Date(Date.now() - 31 * 86400000);
    const hoje = new Intl.DateTimeFormat('sv-SE',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const [dados, usuarios] = await Promise.all([
        Mensagem.aggregate([{$facet:{
            totais:[{$group:{_id:null,tokens:{$sum:{$ifNull:['$tokensGastos',0]}},mensagens:{$sum:1},respostas:{$sum:{$cond:[{$eq:['$role','model']},1,0]}}}}],
            dias:[{$match:{dataCriacao:{$gte:inicio}}},{$group:{_id:{$dateToString:{format:'%Y-%m-%d',date:'$dataCriacao',timezone}},tokens:{$sum:{$ifNull:['$tokensGastos',0]}},mensagens:{$sum:1},respostas:{$sum:{$cond:[{$eq:['$role','model']},1,0]}}}},{$sort:{_id:1}}],
            modalidades:[{$group:{_id:{$ifNull:['$modalidade','chat']},tokens:{$sum:{$ifNull:['$tokensGastos',0]}}}}],
            horas:[{$match:{dataCriacao:{$gte:inicio}}},{$group:{_id:{$hour:{date:'$dataCriacao',timezone}},mensagens:{$sum:1}}},{$sort:{_id:1}}]
        }}]),
        Usuario.countDocuments()
    ]);
    const d=dados[0] || {};
    const total=d.totais?.[0] || {};
    const dia=d.dias?.find(x=>x._id===hoje);
    res.json({totalTokens:total.tokens||0,totalMensagens:total.mensagens||0,totalUsuarios:usuarios,totalRespostas:total.respostas||0,tokensHoje:dia?.tokens||0,respostasHoje:dia?.respostas||0,dias:d.dias||[],modalidades:d.modalidades||[],horas:d.horas||[],hoje});
}
router.get('/tokens', autenticarToken, apenasAdmin, obterAnalytics);
router.get('/permissao', autenticarToken, apenasAdmin, (req,res)=>res.set('Cache-Control','no-store').json({role:'admin'}));
module.exports = router;
