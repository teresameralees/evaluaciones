const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const rateLimit = require('express-rate-limit');
const limitadorLogin = rateLimit({
    windowMs: 15 * 60 * 1000, 
    max: 5, 
    message: { error: "Demasiados intentos de inicio de sesión. Por seguridad, intenta de nuevo en 15 minutos." }
});

router.post('/login', authController.login);
router.post('/login', limitadorLogin, authController.login);
router.post('/cambiar-password', authController.cambiarPasswordForzado);
router.post('/solicitar-recuperacion', authController.solicitarRecuperacionTickets);
module.exports = router;

