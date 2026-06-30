const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const { poolPromise } = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const gerentesRoutes = require('./routes/gerentesRoutes');
const evalRoutes = require('./routes/evalRoutes');
const pdfRoutes = require('./routes/pdfRoutes');
const rhRoutes = require('./routes/rhRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

const rutaFrontend = path.join(__dirname, '../../frontend-evaluaciones');
app.use(express.static(rutaFrontend));

app.use(express.json({ 
    limit: '50mb', // Aumenta el límite porque el HTML del PDF es grande
    type: 'application/json' 
}));

app.use(express.urlencoded({ 
    extended: true, 
    limit: '50mb' 
}));
// ==========================================
// CONFIGURACIÓN GLOBAL (Middlewares)
// ==========================================
const opcionesCors = {
    origin: 'http://localhost', 
    optionsSuccessStatus: 200
};

app.use(cors(opcionesCors));
app.use(helmet());
app.use(express.json()); 

app.use('/api', authRoutes);
app.use('/api/gerente', gerentesRoutes);
app.use('/api/evaluaciones', evalRoutes); 
app.use('/api/expediente', pdfRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/rh', rhRoutes);

// Ruta para el Panel de Desarrollador: Resetear flujo
app.delete('/api/dev/reset-flujo', async (req, res) => {
    const { sql, getConnection } = require('./config/db');
    try {
        const pool = await getConnection();
        await pool.request().query(`
            DELETE FROM Objetivos_Reto;
            DELETE FROM Funciones_Puesto;
            DELETE FROM Evaluaciones_Anuales;
            DELETE FROM Evaluacion_Competencias;
        `);
        res.status(200).json({ success: true, mensaje: "Flujo reseteado. La base de datos está limpia." });
        
    } catch (error) {
        res.status(500).json({ success: false, mensaje: "Error interno. Revisa la terminal." });
    }
});


module.exports = app;