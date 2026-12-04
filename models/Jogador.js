const mongoose = require('mongoose');

const JogadorSchema = new mongoose.Schema({
  usuarioId: { type: mongoose.Schema.Types.ObjectId, ref: "Usuario", unique: true, sparse: true },
  nome: {
    type: String,
    required: true,
    trim: true,
  },
  xp: {
    type: Number,
    default: 0,
  },
  dataCriacao: {
    type: Date,
    default: Date.now,
  },
});

const Jogador = mongoose.model('Jogador', JogadorSchema);

module.exports = Jogador;