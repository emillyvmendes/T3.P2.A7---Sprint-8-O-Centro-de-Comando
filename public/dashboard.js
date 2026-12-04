'use strict';
const $ = id => document.getElementById(id);
const fmt = new Intl.NumberFormat('pt-BR');
const token = localStorage.getItem('rec2tri_token');
const charts = {};
let socket, carregando = false, repetir = false, permitido = false, timer;
const cores = ['#04d361','#57a7dc','#e1a653','#a78bfa'];
function feedback(texto, erro=false) { $('feedback').hidden = !texto; $('feedback').textContent = texto; $('feedback').classList.toggle('error',erro); }
function bloquear(texto) { permitido=false; $('painel').hidden=true; $('atualizar').hidden=true; if(socket)socket.disconnect(); clearInterval(timer); feedback(texto,true); }
function dias(hoje) {
  const d = new Date(`${hoje}T12:00:00Z`);
  return Array.from({length:30},(_,i)=>{const x=new Date(d);x.setUTCDate(x.getUTCDate()-29+i);return x.toISOString().slice(0,10);});
}
function grafico(id,tipo,labels,valores,label,colors) {
  if (!window.Chart) return;
  if (charts[id]) { charts[id].data.labels=labels; charts[id].data.datasets[0].data=valores; charts[id].update('none'); return; }
  const cart = tipo!=='doughnut';
  charts[id]=new Chart($(id),{type:tipo,data:{labels,datasets:[{label,data:valores,backgroundColor:colors,borderColor:cart?'#04d361':'#202024',borderWidth:cart?2:1,tension:.25,fill:false,pointRadius:2}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:!cart,labels:{color:'#e1e1e6'}}},...(cart?{scales:{x:{ticks:{color:'#a8a8b3',maxTicksLimit:12},grid:{color:'#323238'}},y:{beginAtZero:true,ticks:{color:'#a8a8b3',precision:0},grid:{color:'#323238'}}}}:{})}});
}
function render(d) {
  for(const id of ['totalTokens','tokensHoje','totalMensagens','totalUsuarios','totalRespostas','respostasHoje']) $(id).textContent=fmt.format(d[id]||0);
  const porDia=new Map(d.dias.map(x=>[x._id,x.tokens])); const ds=dias(d.hoje);
  grafico('graficoTokens','line',ds.map(x=>x.slice(8)+'/'+x.slice(5,7)),ds.map(x=>porDia.get(x)||0),'Tokens','#04d361');
  const canais=['chat','imagem','documento','sala'];const map=new Map(d.modalidades.map(x=>[x._id,x.tokens]));
  grafico('graficoModalidades','doughnut',['Texto','Imagens','Documentos RAG','Sala pública'],canais.map(x=>map.get(x)||0),'Tokens',cores);
  const h=new Map(d.horas.map(x=>[x._id,x.mensagens]));
  grafico('graficoHoras','bar',Array.from({length:24},(_,i)=>String(i).padStart(2,'0')+'h'),Array.from({length:24},(_,i)=>h.get(i)||0),'Mensagens','#57a7dc');
  $('atualizado').textContent='Última atualização: '+new Date().toLocaleTimeString('pt-BR');
  feedback(window.Chart?'':'Chart.js não carregou; os totais continuam disponíveis.',!window.Chart);
}
async function carregar() {
  if(!token || localStorage.getItem('rec2tri_token')!==token) return bloquear('Faça login novamente para acessar o painel.');
  if(carregando){repetir=true;return;}
  carregando=true; $('atualizar').disabled=true;
  try {
    const r=await fetch('/api/analytics/tokens',{cache:'no-store',headers:{Authorization:'Bearer '+token}});
    if(r.status===401)return bloquear('Sessão inválida ou expirada. Volte ao chat e faça login.');
    if(r.status===403)return bloquear('Acesso restrito a administradores (403).');
    if(!r.ok)throw new Error('HTTP '+r.status);
    const d=await r.json(); permitido=true; $('painel').hidden=false; $('atualizar').hidden=false; render(d);
  }catch(e){feedback('Não foi possível atualizar as métricas. '+e.message,true);$('atualizar').hidden=false;}
  finally{carregando=false;$('atualizar').disabled=false;if(repetir){repetir=false;if(permitido)carregar();}}
}
function conectar() {
  if(!permitido || socket || !window.io) return;
  socket=io({transports:['websocket'],auth:{token,painel:true}});
  const status=(s,on=false)=>{$('socketStatus').textContent='● '+s;$('socketStatus').classList.toggle('on',on);};
  socket.on('connect',()=>{status('WebSocket ativo',true);carregar();});
  socket.on('disconnect',()=>status('WebSocket desconectado'));
  socket.on('connect_error',()=>status('Atualização periódica'));
  socket.on('novoGastoDeToken',()=>carregar());
}
$('atualizar').addEventListener('click',async()=>{await carregar();conectar();});
window.addEventListener('storage',e=>{if(e.key==='rec2tri_token'||e.key===null)bloquear('Sessão alterada. Volte ao chat.');});
(async()=>{await carregar();if(permitido){conectar();timer=setInterval(carregar,30000);}})();
