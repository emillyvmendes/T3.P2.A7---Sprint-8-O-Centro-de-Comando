const $ = id => document.getElementById(id);
const tokenKey='rec2tri_token', nameKey='rec2tri_nome';
const historico=$('historico'), campo=$('campoTexto'), imagem=$('imagem'), enviar=$('btnEnviar');
const docHistorico=$('historicoDocumento'), docUpload=$('docUpload');
let cadastro=false, ocupado=false, sessao=0, modo='chat', documentoAtivo=null;
function token(){return localStorage.getItem(tokenKey);}
function logout(){$('btnDashboard').hidden=true;sessao++;localStorage.removeItem(tokenKey);localStorage.removeItem(nameKey);$('chatContainer').style.display='none';$('authContainer').style.display='flex';historico.replaceChildren();$('authSenha').value='';imagem.value='';$('anexoNome').textContent='Nenhuma imagem selecionada';$('modalRanking').style.display='none';docHistorico.replaceChildren();docUpload.value='';$('docManter').checked=false;documentoAtivo=null;atualizarDocStatus();alternarModo('chat',true);}
async function api(url,opts={}) {
  const headers={...opts.headers}; if(token())headers.Authorization='Bearer '+token();
  const r=await fetch(url,{...opts,headers});
  const d=await r.json().catch(()=>({}));
  if(!r.ok){if(r.status===401 && url.startsWith('/api/chat'))logout();throw new Error(d.erro || `HTTP ${r.status}`);}return d;
}
async function verificarSaudeAPI(){
  try{const r=await fetch('/api/health',{cache:'no-store'});const d=await r.json();if(!r.ok||d.status!=='ok')throw new Error();$('statusDot').classList.add('online');$('statusText').textContent='Sistema Operacional';}catch{$('statusDot').classList.remove('online');$('statusText').textContent='API Offline';}
}
function modoCadastro(v){cadastro=v;$('authTitle').textContent=v?'📝 Criar Nova Conta':'🔑 Entrar no Guardião Tech';$('authNome').style.display=v?'block':'none';$('authBtnSubmit').textContent=v?'Cadastrar':'Entrar';$('authToggleLink').textContent=v?'Já tem uma conta? Entrar':'Não tem uma conta? Cadastre-se';}
$('authToggleLink').addEventListener('click',()=>modoCadastro(!cadastro));
$('authBtnSubmit').addEventListener('click',async()=>{
  const b=$('authBtnSubmit');b.disabled=true;
  try{const d=await api('/api/auth/'+(cadastro?'register':'login'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({nome:$('authNome').value.trim(),email:$('authEmail').value.trim(),senha:$('authSenha').value})});
    if(cadastro){modoCadastro(false);alert('Cadastro realizado! Faça login.');}else{localStorage.setItem(tokenKey,d.token);localStorage.setItem(nameKey,d.nome);await iniciarChat();}
  }catch(e){alert(e.message);}finally{b.disabled=false;}
});
function adicionarMensagem(texto,papel='bot',url,alvo=historico){
  const div=document.createElement('div');div.classList.add('mensagem',papel);
  if(papel==='bot'&&window.marked&&window.DOMPurify){div.innerHTML=DOMPurify.sanitize(marked.parse(texto||''),{FORBID_TAGS:['img','iframe','form','style']});}else{div.textContent=texto||'';}
  if(url){try{const u=new URL(url);if(u.protocol==='https:'&&u.hostname==='res.cloudinary.com'){const img=document.createElement('img');img.src=u.href;img.alt='Imagem enviada';div.append(img);}}catch{}}
  alvo.append(div);alvo.scrollTop=alvo.scrollHeight;return div;
}
async function iniciarChat(){
  const t=token();if(!t)return;
  try{const msgs=await api('/api/chat/historico');if(token()!==t)return;historico.replaceChildren();msgs.forEach(m=>adicionarMensagem(m.conteudo,m.role==='user'?'usuario':'bot',m.imagemUrl));$('userWelcome').textContent='🎮 Olá, '+(localStorage.getItem(nameKey)||'Jogador');$('authContainer').style.display='none';$('chatContainer').style.display='flex';verificarSaudeAPI();verificarAdmin(t);await carregarDocumento(t);}catch(e){if(token())alert(e.message);}
}
$('btnLogout').addEventListener('click',logout);
$('btnImagem').addEventListener('click',()=>imagem.click());
imagem.addEventListener('change',()=>{$('anexoNome').textContent=imagem.files[0]?.name||'Nenhuma imagem selecionada';});
function lerImagem(file){return new Promise((resolve,reject)=>{if(file.size>2.5*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type))return reject(new Error('Use PNG, JPEG ou WEBP de até 2,5 MiB.'));const r=new FileReader();r.onerror=()=>reject(new Error('Falha na leitura.'));r.onload=()=>resolve({mime:file.type,data:String(r.result).split(',')[1]});r.readAsDataURL(file);});}
function atualizarDocStatus() {
  $('docStatus').textContent=documentoAtivo?'Documento ativo: '+documentoAtivo:'Nenhum documento ativo';
  $('docRemover').disabled=ocupado||!documentoAtivo;
}
function alternarModo(novo, forcar=false) {
  if(ocupado&&!forcar)return;
  modo=novo;
  const doc=modo==='documento';
  historico.hidden=doc;docHistorico.hidden=!doc;$('painelDocumento').hidden=!doc;
  $('btnImagem').hidden=doc;$('anexoNome').hidden=doc;$('btnLimpar').hidden=doc;
  $('modoChat').setAttribute('aria-pressed',String(!doc));$('modoDocumento').setAttribute('aria-pressed',String(doc));
  campo.placeholder=doc?'Pergunte sobre o documento...':'Digite sua resposta...';
  campo.value='';
}
async function carregarDocumento(t=token()) {
  try {
    const d=await api('/api/chat/documento');
    if(!t||token()!==t)return;
    documentoAtivo=d.documento||null;$('docManter').checked=Boolean(documentoAtivo);atualizarDocStatus();
    if(documentoAtivo)alternarModo('documento');
  }catch(e){if(token()===t) $('docStatus').textContent='Não foi possível consultar a sessão de documento.';}
}
$('modoChat').addEventListener('click',()=>alternarModo('chat'));
$('modoDocumento').addEventListener('click',()=>alternarModo('documento'));
function bloquearEnvio(valor){
  ocupado=valor;
  for(const id of ['btnEnviar','btnLimpar','modoChat','modoDocumento','docUpload','docManter','btnImagem']) $(id).disabled=valor;
  atualizarDocStatus();
}
$('docRemover').addEventListener('click',async()=>{
  if(ocupado||!token())return;
  const atual=sessao;bloquearEnvio(true);
  try{await api('/api/chat/documento',{method:'DELETE'});if(sessao!==atual)return;documentoAtivo=null;docUpload.value='';$('docManter').checked=false;docHistorico.replaceChildren();}
  catch(e){if(sessao===atual)adicionarMensagem('Erro: '+e.message,'bot',null,docHistorico);}
  finally{bloquearEnvio(false);}
});
$('formChat').addEventListener('submit',async e=>{
  e.preventDefault();if(ocupado||!token())return;
  const texto=campo.value.trim();if(!texto)return;
  const atual=sessao, doc=modo==='documento', alvo=doc?docHistorico:historico;
  bloquearEnvio(true);let msg;
  try{
    if(doc){
      const arquivo=docUpload.files[0];
      if(!arquivo&&!documentoAtivo)throw new Error('Selecione um PDF ou TXT para consultar.');
      if(arquivo&&(!/\.(pdf|txt)$/i.test(arquivo.name)||arquivo.size>4*1024*1024))throw new Error('Use PDF ou TXT de até 4 MiB.');
      if(texto.length>2000)throw new Error('Digite uma pergunta de até 2.000 caracteres.');
      const formData=new FormData();formData.append('pergunta',texto);formData.append('manter',String($('docManter').checked));
      if(arquivo)formData.append('documento', arquivo);
      msg=adicionarMensagem(texto,'usuario',null,alvo);
      const d=await api('/api/chat/documento',{method:'POST',body:formData});
      if(sessao!==atual)return;
      const resposta=adicionarMensagem(d.resposta,'bot',null,alvo);
      if(d.evidencias?.length){const bloco=document.createElement('div');bloco.className='evidencias';const titulo=document.createElement('strong');titulo.textContent='Trechos do documento';bloco.append(titulo);for(const trecho of d.evidencias){const q=document.createElement('blockquote');q.textContent=trecho;bloco.append(q);}resposta.append(bloco);}
      documentoAtivo=d.persistido?d.documento:null;
      if(d.persistido)docUpload.value='';
      atualizarDocStatus();campo.value='';alvo.scrollTop=alvo.scrollHeight;
    }else{
      const arquivo=imagem.files[0];const anexo=arquivo?await lerImagem(arquivo):undefined;if(sessao!==atual)return;
      msg=adicionarMensagem(texto,'usuario');
      const d=await api('/api/chat/enviar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({texto,imagem:anexo})});
      if(sessao!==atual)return;
      if(d.imagemUrl){const img=document.createElement('img');img.src=d.imagemUrl;img.alt='Imagem enviada';msg.append(img);}
      adicionarMensagem(d.resposta);campo.value='';imagem.value='';$('anexoNome').textContent='Nenhuma imagem selecionada';
    }
  }catch(e){if(sessao===atual){msg?.remove();adicionarMensagem('Erro: '+e.message,'bot',null,alvo);}}
  finally{bloquearEnvio(false);campo.focus();}
});
$('btnLimpar').addEventListener('click',async()=>{if(ocupado||!confirm('Deseja apagar seu histórico?'))return;try{await api('/api/chat/limpar',{method:'DELETE'});historico.replaceChildren();}catch(e){alert(e.message);}});
$('btnRanking').addEventListener('click',async()=>{const lista=$('listaRanking');$('modalRanking').style.display='flex';lista.textContent='Carregando...';try{const jogadores=await api('/api/chat/ranking');lista.replaceChildren();if(!jogadores.length)lista.textContent='Nenhum jogador pontuou ainda.';jogadores.forEach((j,i)=>{const li=document.createElement('li');li.className='ranking-item';const a=document.createElement('span'),b=document.createElement('strong');a.textContent=`${i+1}º - ${j.nome}`;b.textContent=`${j.xp} XP`;li.append(a,b);lista.append(li);});}catch(e){lista.textContent=e.message;}});
$('fecharModal').addEventListener('click',()=>$('modalRanking').style.display='none');
verificarSaudeAPI();setInterval(verificarSaudeAPI,30000);if(token())iniciarChat();

async function verificarAdmin(t){
  $('btnDashboard').hidden=true;
  try { const r=await fetch('/api/analytics/permissao',{headers:{Authorization:'Bearer '+t},cache:'no-store'}); if(token()===t && r.ok) $('btnDashboard').hidden=false; } catch {}
}
