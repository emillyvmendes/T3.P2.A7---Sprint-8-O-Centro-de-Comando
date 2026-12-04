const express = require('express');
const multer = require('multer');
const { tipoDocumento, MAX_BYTES } = require('../services/rag');
const controller = require('../controllers/documentController');
const router = express.Router();
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_BYTES, files: 1, fields: 3, fieldSize: 10000, parts: 5 },
    fileFilter(req, file, cb) {
        try { tipoDocumento(file.originalname, file.mimetype); cb(null, true); }
        catch (erro) { cb(erro); }
    }
});
// O router inteiro é protegido pelo JWT no server.js, antes de Multer.
router.post('/', (req, res, next) => {
    upload.single('documento')(req, res, erro => {
        if (!erro) return next();
        const status = erro.code === 'LIMIT_FILE_SIZE' ? 413 : erro.status || 400;
        return res.status(status).json({ erro: status === 413 ? 'Limite de 4 MiB por documento.' : status === 415 ? 'Envie apenas arquivos PDF ou TXT.' : 'Upload de documento inválido.' });
    });
}, controller.consultar);
router.get('/', controller.status);
router.delete('/', controller.remover);
module.exports = router;
