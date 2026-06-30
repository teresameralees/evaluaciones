const { sql, getConnection } = require('../config/db');

const getEquipo = async (req, res) => {
    try {
        const { num_jefe } = req.params;
        const pool = await getConnection();

        const resultado = await pool.request()
            .input('num_jefe', sql.VarChar, num_jefe)
            .query(`
                SELECT 
                    e.numero_empleado, 
                    e.nombre_completo, 
                    e.puesto,
                    eva.id_evaluacion,
                    ISNULL(eva.fase_actual, 'Sin Iniciar') as fase_actual,
                    eva.comentarios_seguimiento,
                    eva.notasPrivadas,
                    eva.total_reto, 
                    eva.total_funcional, 
                    eva.total_competencias, 
                    eva.calificacion_final,
                    eva.dnc_cursos,          
                    eva.dnc_acompanamiento,  
                ISNULL((
                        SELECT TOP 1 1 
                        FROM Objetivos_Reto obj 
                        WHERE obj.id_evaluacion = eva.id_evaluacion 
                          AND obj.comentarios IS NOT NULL 
                          AND LTRIM(RTRIM(obj.comentarios)) != ''
                    ), 0) AS tiene_comentarios_f1
                FROM Empleados e
                OUTER APPLY (
                    SELECT TOP 1 id_evaluacion, fase_actual, comentarios_seguimiento, notasPrivadas,
                                 total_reto, total_funcional, total_competencias, calificacion_final,
                                 dnc_cursos, dnc_acompanamiento
                    FROM Evaluaciones_Anuales
                    WHERE LTRIM(RTRIM(numero_empleado)) = LTRIM(RTRIM(e.numero_empleado)) 
                    AND periodo_anio = YEAR(GETDATE())
                    ORDER BY id_evaluacion DESC
                ) eva
                WHERE e.jefe_inmediato_id = @num_jefe 
            `);

        res.json(resultado.recordset);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener el equipo', detalle: error.message });
    }
};

const getEmpleadosBasico = async (req, res) => {
    try {
        const { num_jefe } = req.params;
        const pool = await getConnection();

        const resultado = await pool.request()
            .input('num_jefe', sql.VarChar, num_jefe)
            .query(`SELECT numero_empleado, nombre_completo, puesto FROM Empleados WHERE jefe_inmediato_id = @num_jefe`);

        res.json(resultado.recordset);
    } catch (error) { 
        res.status(500).json({ mensaje: 'Error al obtener empleados' }); 
    }
};

module.exports = { getEquipo, getEmpleadosBasico };