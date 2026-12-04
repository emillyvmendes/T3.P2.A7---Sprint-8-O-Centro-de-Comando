const { createHash } = require('node:crypto');
const MAX_IMAGE = 2.5 * 1024 * 1024;
function validarImagem(imagem) {
  if (!imagem || typeof imagem !== 'object') throw new Error('Envie uma imagem.');
  const { mime, data } = imagem;
  if (!['image/jpeg','image/png','image/webp'].includes(mime) || typeof data !== 'string' || data.length > Math.ceil(MAX_IMAGE / 3) * 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data) || data.length % 4 !== 0) throw new Error('Imagem inválida ou maior que 2,5 MiB.');
  const b = Buffer.from(data, 'base64');
  const png = b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  const jpg = b[0] === 255 && b[1] === 216 && b[2] === 255;
  const webp = b.toString('ascii',0,4) === 'RIFF' && b.toString('ascii',8,12) === 'WEBP';
  if (b.length > MAX_IMAGE || !({ 'image/png':png,'image/jpeg':jpg,'image/webp':webp })[mime]) throw new Error('Formato de imagem inválido.');
  return { mime, data };
}
function configCloudinary(env = process.env) {
  if (env.CLOUDINARY_URL) {
    const u = new URL(env.CLOUDINARY_URL);
    if (u.protocol !== 'cloudinary:') throw new Error('Cloudinary inválido');
    return { cloud: u.hostname, key: decodeURIComponent(u.username), secret: decodeURIComponent(u.password) };
  }
  return { cloud: env.CLOUDINARY_CLOUD_NAME, key: env.CLOUDINARY_API_KEY, secret: env.CLOUDINARY_API_SECRET };
}
async function subirImagem(imagem, fetcher = fetch) {
  const { cloud, key, secret } = configCloudinary();
  if (!cloud || !/^[a-zA-Z0-9_-]+$/.test(cloud) || !key || !secret) throw new Error('Cloudinary não configurado');
  const timestamp = String(Math.floor(Date.now()/1000));
  const folder = 'rec2tri_sprint5';
  const signature = createHash('sha1').update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest('hex');
  const form = new FormData();
  for (const [k,v] of Object.entries({ file: `data:${imagem.mime};base64,${imagem.data}`, folder, timestamp, api_key:key, signature })) form.append(k,v);
  const r = await fetcher(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method:'POST', body:form, signal:AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`Cloudinary HTTP ${r.status}`);
  const dados = await r.json();
  const url = new URL(dados.secure_url);
  if (url.protocol !== 'https:' || url.hostname !== 'res.cloudinary.com') throw new Error('URL de imagem inválida');
  return url.href;
}
async function buscarClimaTempoReal(cidade, fetcher = fetch) {
  if (typeof cidade !== 'string' || !cidade.trim() || cidade.length > 120 || !process.env.WEATHER_API_KEY) return { erro:'Consulta indisponível.' };
  try {
    const params = new URLSearchParams({q:cidade.trim(), units:'metric', lang:'pt_br', appid:process.env.WEATHER_API_KEY});
    const r = await fetcher(`https://api.openweathermap.org/data/2.5/weather?${params}`, {signal:AbortSignal.timeout(10000)});
    if (!r.ok) return {erro:`Consulta indisponível (HTTP ${r.status}).`};
    const d = await r.json();
    return { cidade:d.name, temperaturaC:d.main.temp, descricao:d.weather[0].description };
  } catch { return {erro:'Não foi possível consultar o clima.'}; }
}
module.exports = { validarImagem, configCloudinary, subirImagem, buscarClimaTempoReal };
