const express = require('express');
const router = express.Router();
const evalController = require('../controllers/evalController');
const {verificarGafete, verificarJefe} = require('../middlewares/auth');


router.get('/expediente/:num_empleado', verificarGafete, evalController.getExpediente);
router.get('/anuales/:emp', verificarGafete, evalController.getTotalesAnuales);
router.post('/planeacion/guardar', verificarGafete, evalController.guardarPlaneacion);
router.put('/guardar', verificarGafete, evalController.guardarCampoGenerico);
router.put('/guardar_f3', verificarGafete, verificarJefe, evalController.guardarF3);
router.put('/guardar_f5', verificarGafete, verificarJefe, evalController.guardarF5);

router.post('/guardar-seguimiento', verificarGafete, verificarJefe, evalController.guardarSeguimiento);
router.put('/funciones/guardar', verificarGafete, evalController.guardarFuncionIndividual);
router.put('/objetivos/guardar', verificarGafete, evalController.guardarObjetivoIndividual);

router.put('/calcular-total/:num_empleado', verificarGafete, verificarJefe, evalController.calcularTotalAnual);
router.put('/finalizar', verificarGafete, verificarJefe, evalController.finalizarExpediente);

module.exports = router;