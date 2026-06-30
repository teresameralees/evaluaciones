const express = require('express');
const router = express.Router();
const pdfController = require('../controllers/pdfController');
const {verificarGafete} = require('../middlewares/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const { num } = req.params;
        const dir = path.join(process.cwd(), 'temp_pdfs', num);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        cb(null, file.originalname);
    }
});
const upload = multer({ storage });

router.post('/generar-pdf/:empleadoID', verificarGafete, pdfController.generarPDF);
router.post('/subir/:num', verificarGafete, upload.single('pdf'), pdfController.subirPDF);
router.get('/descargar-final/:num', verificarGafete, pdfController.descargarFinal);

module.exports = router;