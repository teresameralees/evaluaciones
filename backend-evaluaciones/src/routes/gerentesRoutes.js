const express = require('express');
const router = express.Router();
const gerentesController = require('../controllers/gerentesController');
const {verificarGafete, verificarJefe} = require('../middlewares/auth');

router.get('/mi-equipo/:num_jefe', verificarGafete, verificarJefe, gerentesController.getEquipo);
router.get('/empleados-disponibles/:num_jefe', verificarGafete, verificarJefe,  gerentesController.getEmpleadosBasico);

module.exports = router;