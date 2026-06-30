const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verificarGafete, verificarAdmin } = require('../middlewares/auth');

router.use(verificarGafete);
router.use(verificarAdmin); 

router.post('/usuarios', adminController.crearUsuario);
router.get('/usuarios', adminController.obtenerUsuarios); 
router.get('/plantas', adminController.obtenerPlantas); 
router.post('/plantas', adminController.agregarPlanta); 

router.put('/plantas/:id_planta', adminController.editarPlanta); 
router.delete('/plantas/:id_planta', adminController.eliminarPlanta); 

router.put('/usuarios/:num_empleado', adminController.actualizarUsuario); 
router.delete('/usuarios/:num_empleado', adminController.eliminarUsuario); 
router.put('/usuarios/:num_empleado/reset-password', adminController.resetearPassword);   
router.get('/solicitudes-password', adminController.obtenerSolicitudesPassword);
module.exports = router;