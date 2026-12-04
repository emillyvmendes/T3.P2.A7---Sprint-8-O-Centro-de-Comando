const jwt = require('jsonwebtoken');
module.exports = function autenticarToken(req, res, next) {
  const match = /^Bearer (\S+)$/i.exec(req.headers.authorization || '');
  if (!match) return res.status(401).json({ erro: 'Token não fornecido.' });
  try {
    const usuario = jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (!/^[a-f0-9]{24}$/i.test(String(usuario.id)) || typeof usuario.nome !== 'string') throw new Error();
    req.usuario = usuario;
    next();
  } catch { return res.status(401).json({ erro: 'Token inválido ou expirado.' }); }
};
