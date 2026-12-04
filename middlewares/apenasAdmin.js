const Usuario = require('../models/Usuario');
// Verifica a permissão do JWT e o estado atual da conta no banco.
async function apenasAdmin(req, res, next) {
    if (req.usuario?.role === 'admin') {
        try {
            if (await Usuario.exists({_id: req.usuario.id, role: 'admin'})) return next();
            return res.status(403).json({erro:'Acesso restrito a administradores.'});
        } catch (erro) { return next(erro); }
    } else {
        return res.status(403).json({erro:'Acesso restrito a administradores.'});
    }
}
module.exports = apenasAdmin;
