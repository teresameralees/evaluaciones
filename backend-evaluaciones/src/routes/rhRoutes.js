const express = require('express');
const router = express.Router();

const rhController = require('../controllers/rhController'); 
const { verificarGafete, verificarRH } = require('../middlewares/auth');
router.use(verificarGafete);
router.get('/config', rhController.getConfiguracion);
router.get('/directorio', rhController.getDirectorioGlobal);
router.put('/programar', rhController.programarCierre);
router.put('/bloquear', rhController.bloquearPlaneacion);
router.put('/desbloquear', rhController.desbloquearPlaneacion);

module.exports = router;