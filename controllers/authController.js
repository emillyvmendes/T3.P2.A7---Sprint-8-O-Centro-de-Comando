const Usuario = require('../models/Usuario');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('node:crypto');
async function registrar(req, res) {
  try {
    const { nome, email, senha } = req.body || {};
    if (typeof nome !== 'string' || !nome.trim() || nome.length > 80 || typeof email !== 'string' || email.length > 254 || !/^\S+@\S+\.\S+$/.test(email.trim()) || typeof senha !== 'string' || senha.length < 8 || Buffer.byteLength(senha) > 72) return res.status(400).json({ erro: 'Informe nome, e-mail válido e senha de pelo menos 8 caracteres (máximo 72 bytes).' });
    await Usuario.create({ nome: nome.trim(), email: email.trim().toLowerCase(), senha });
    return res.status(201).json({ mensagem: 'Usuário cadastrado com sucesso!' });
  } catch (e) { if(e.code === 11000) return res.status(409).json({erro:'Este e-mail já está cadastrado.'}); console.error('Cadastro:',e.name); return res.status(500).json({erro:'Erro interno ao registrar usuário.'}); }
}
async function login(req, res) {
  try {
    const { email, senha } = req.body || {};
    if (typeof email !== 'string' || typeof senha !== 'string' || Buffer.byteLength(senha) > 72) return res.status(400).json({erro:'Informe e-mail e senha.'});
    const usuario = await Usuario.findOne({ email: email.trim().toLowerCase() });
    if (!usuario || !await bcrypt.compare(senha, usuario.senha)) return res.status(401).json({erro:'Credenciais inválidas.'});
    if (!process.env.JWT_SECRET) throw new Error('JWT ausente');
    const role = usuario.role === "admin" ? "admin" : "user";
    const token = jwt.sign({ id: String(usuario._id), nome: usuario.nome, role }, process.env.JWT_SECRET, { algorithm:'HS256', expiresIn:'8h', jwtid:randomUUID() });
    return res.json({ token, nome: usuario.nome, role });
  } catch(e) { console.error('Login:',e.name); return res.status(500).json({erro:'Erro interno ao realizar login.'}); }
}
module.exports = { registrar, login };
