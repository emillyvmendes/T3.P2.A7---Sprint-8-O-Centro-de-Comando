const mongoose = require('mongoose');
const schema = new mongoose.Schema({
    usuarioId: { type: mongoose.Schema.Types.ObjectId, required: true },
    sessao: { type: String, required: true },
    nome: { type: String, required: true },
    texto: { type: String, required: true, select: false },
    expiraEm: { type: Date, required: true }
});
schema.index({ usuarioId: 1, sessao: 1 }, { unique: true });
schema.index({ expiraEm: 1 }, { expireAfterSeconds: 0 });
module.exports = mongoose.model('DocumentoSessao', schema);
