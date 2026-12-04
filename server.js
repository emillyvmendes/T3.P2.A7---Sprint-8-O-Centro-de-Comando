require('dotenv').config({ quiet: true });
const dns = require('node:dns');
if (!process.env.VERCEL) dns.setServers(['8.8.8.8', '1.1.1.1']);
const express = require('express');
const mongoose = require('mongoose');
const path = require('node:path');
const { criarHealthCheck } = require('./health');
const chatRoutes = require('./routes/chatRoutes');
const authRoutes = require('./routes/authRoutes');
const documentRoutes = require('./routes/documentRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const Usuario = require('./models/Usuario');
const { configurarNotificador, registrarMetrica } = require('./services/telemetria');
const autenticarToken = require('./middlewares/authMiddleware');
const { createServer } = require('node:http');
const { configurarSala } = require('./sockets/salaPublica');
const { createAdapter } = require('@socket.io/mongo-adapter');
const app = express();
let pendente;
async function conectarMongoDB() {
  if (mongoose.connection.readyState === 1) return;
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI ausente');
  if (!pendente) pendente = mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000, maxPoolSize: 5
  }).finally(() => { pendente = null; });
  await pendente;
}
app.disable('x-powered-by');
app.use(express.json({ limit: '4mb' }));
app.get('/api/health', async (req, res) => {
  try { await conectarMongoDB(); } catch { /* health retorna 503 */ }
  return criarHealthCheck(mongoose.connection)(req, res);
});
async function exigirBanco(req, res, next) {
  try { await conectarMongoDB(); next(); }
  catch (err) { console.error('MongoDB:', err.name, err.code || ''); res.status(503).json({ erro: 'Banco de dados indisponível.' }); }
}
app.use('/api/chat/documento', autenticarToken, exigirBanco, documentRoutes);
app.use('/api/analytics', autenticarToken, exigirBanco, analyticsRoutes);
app.use('/api', exigirBanco);
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api', (req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));
app.use(express.static(path.join(__dirname, 'public')));
app.get('/chat', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.too.large') return res.status(413).json({ erro: 'Arquivo muito grande.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ erro: 'JSON inválido.' });
  console.error('Servidor:', err.name);
  res.status(500).json({ erro: 'Erro interno.' });
});
// O servidor HTTP recebe tanto Express quanto upgrades WebSocket.
const server = createServer(app);
let preparandoSala;
async function prepararSala(io) {
  // Em produção os clientes podem ficar em instâncias diferentes.
  if (!process.env.VERCEL && process.env.SOCKET_MONGO_ADAPTER !== '1') return;
  if (!preparandoSala) {
    preparandoSala = (async () => {
      await conectarMongoDB();
      const eventos = mongoose.connection.db.collection('rec2tri_sprint7_socket_eventos');
      await eventos.createIndex({ createdAt: 1 }, { expireAfterSeconds: 300 });
      io.adapter(createAdapter(eventos, { addCreatedAtField: true }));
    })().catch(e => { preparandoSala = null; throw e; });
  }
  await preparandoSala;
}
const io = configurarSala(server, {
  preparar: prepararSala,
  verificarAdmin: async id => Boolean(await Usuario.exists({_id:id,role:'admin'})),
  registrarSala: (id, papel, quantidade) => registrarMetrica(id,'sala',papel,quantidade)
});
configurarNotificador(async quantidade => {
  await prepararSala(io);
  io.to('administradores').emit('novoGastoDeToken', quantidade);
});
if (require.main === module && !process.env.VERCEL) {
  server.listen(process.env.PORT || 3000, () => console.log(`Servidor: http://localhost:${process.env.PORT || 3000}`));
  conectarMongoDB().then(() => console.log('MongoDB conectado.')).catch(e => console.error('MongoDB:', e.name, e.code || ''));
}
module.exports = server;
