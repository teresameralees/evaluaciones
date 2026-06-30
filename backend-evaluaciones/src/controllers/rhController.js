const { sql, getConnection } = require('../config/db');

// ==========================================
// 1. OBTENER DIRECTORIO GLOBAL
// ==========================================
const getDirectorioGlobal = async (req, res) => {
    try {
        const pool = await getConnection();
        
        // 1. Obtener la información del usuario de RH logueado desde el token
        const miPlanta = req.usuarioLogueado.id_planta; 
        const soyAdminGlobal = req.usuarioLogueado.es_admin;

        // 2. Construir la consulta base
        let query = `
            SELECT 
                e.numero_empleado, 
                e.nombre_completo, 
                e.departamento, 
                e.puesto,
                e.id_planta, -- Útil incluirlo si necesitas mapearlo o validarlo
                ISNULL(jefe.nombre_completo, 'Sin Jefe Asignado') AS nombre_jefe,
                ISNULL(eva.fase_actual, 'Sin Iniciar') AS fase_actual,
                ISNULL(eva.calificacion_final, 0) AS calificacion_final
            FROM Empleados e
            LEFT JOIN Empleados jefe 
                ON e.jefe_inmediato_id = jefe.numero_empleado
            LEFT JOIN Evaluaciones_Anuales eva 
                ON LTRIM(RTRIM(e.numero_empleado)) = LTRIM(RTRIM(eva.numero_empleado))
                AND eva.periodo_anio = YEAR(GETDATE())
            WHERE 1=1
        `;

        // 3. Si NO es administrador global de TI, aplicamos el filtro estricto de su planta
        if (!soyAdminGlobal) {
            query += ` AND e.id_planta = @planta_usuario`;
        }

        query += ` ORDER BY e.departamento ASC, e.nombre_completo ASC`;

        const request = pool.request();
        
        // Si aplica el filtro, inyectamos el parámetro de forma segura contra SQL Injection
        if (!soyAdminGlobal) {
            request.input('planta_usuario', sql.Int, miPlanta); // O sql.VarChar si tu columna guarda texto duro
        }

        const resultado = await request.query(query);
        res.status(200).json(resultado.recordset);

    } catch (error) {
        console.error("Error crítico en getDirectorioGlobal:", error);
        res.status(500).json({ error: 'Error al obtener el directorio global estructurado por planta' });
    }
};

// ==========================================
// 2. LEER EL ESTADO ACTUAL DEL BLOQUEO
// ==========================================
const getConfiguracion = async (req, res) => {
    try {
        const pool = await getConnection();
        const { sql } = require('../config/db'); 
        
        const currentYear = new Date().getFullYear();
        
        const result = await pool.request()
            .input('anio', sql.Int, currentYear)
            .query(`SELECT * FROM Configuracion_Sistema WHERE anio = @anio`);
            
        res.json(result.recordset[0] || { planeacion_bloqueada: false, fecha_cierre: null });
    } catch (error) { 
        res.status(500).json({ error: "Error al leer configuración" }); 
    }
};

// ==========================================
// 3. BLOQUEO INMEDIATO (Botón Rojo)
// ==========================================
const bloquearPlaneacion = async (req, res) => {
    try {
        const pool = await getConnection();
        const { sql } = require('../config/db');
        
        const currentYear = new Date().getFullYear();

        const result = await pool.request()
            .input('anio', sql.Int, currentYear)
            .query(`
                UPDATE Configuracion_Sistema 
                SET planeacion_bloqueada = 1, fecha_cierre = NULL 
                WHERE anio = @anio
            `);

        if (result.rowsAffected[0] === 0) {
            await pool.request()
                .input('anio', sql.Int, currentYear)
                .query(`
                    INSERT INTO Configuracion_Sistema (anio, planeacion_bloqueada, fecha_cierre)
                    VALUES (@anio, 1, NULL)
                `);
        }

        const check = await pool.request()
            .input('anio', sql.Int, currentYear)
            .query(`SELECT planeacion_bloqueada FROM Configuracion_Sistema WHERE anio = @anio`);
            

        res.json({ mensaje: "Sistema bloqueado exitosamente" });
    } catch (error) { 
        res.status(500).json({ error: "Error al bloquear en BD" }); 
    }
};

// ==========================================
// 4. PROGRAMAR FECHA (Botón Blanco)
// ==========================================
const programarCierre = async (req, res) => {
    try {
        const { fecha } = req.body;
        const pool = await getConnection();
        const { sql } = require('../config/db');
        
        const currentYear = new Date().getFullYear();

        const result = await pool.request()
            .input('anio', sql.Int, currentYear)
            .input('bloqueado', sql.Bit, 0)
            .input('fecha', sql.Date, fecha)
            .query(`
                UPDATE Configuracion_Sistema 
                SET planeacion_bloqueada = @bloqueado, fecha_cierre = @fecha 
                WHERE anio = @anio
            `);

        if (result.rowsAffected[0] === 0) {
            await pool.request()
                .input('anio', sql.Int, currentYear)
                .input('bloqueado', sql.Bit, 0)
                .input('fecha', sql.Date, fecha)
                .query(`
                    INSERT INTO Configuracion_Sistema (anio, planeacion_bloqueada, fecha_cierre)
                    VALUES (@anio, @bloqueado, @fecha)
                `);
        }
            

        res.json({ mensaje: "Fecha programada exitosamente" });
    } catch (error) { 
        res.status(500).json({ error: "Error al programar en BD" }); 
    }
};

// ==========================================
// 5. DESBLOQUEAR (Botón Verde de Emergencia)
// ==========================================
const desbloquearPlaneacion = async (req, res) => {
    try {
        const pool = await getConnection();
        const { sql } = require('../config/db');
        const currentYear = new Date().getFullYear();

        await pool.request()
            .input('anio', sql.Int, currentYear)
            .query(`
                UPDATE Configuracion_Sistema 
                SET planeacion_bloqueada = 0, fecha_cierre = NULL 
                WHERE anio = @anio
            `);

        res.json({ mensaje: "Sistema desbloqueado exitosamente" });
    } catch (error) { 
        res.status(500).json({ error: "Error al desbloquear en BD" }); 
    }
};
module.exports = {
    getDirectorioGlobal,
    getConfiguracion,
    bloquearPlaneacion,
    programarCierre,
    desbloquearPlaneacion
};