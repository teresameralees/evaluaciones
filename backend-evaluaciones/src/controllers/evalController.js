const { sql, getConnection } = require('../config/db');

// ==========================================
// OBTENER EXPEDIENTE COMPLETO (Para F1, F2, F3 y F5)
// ==========================================
const getExpediente = async (req, res) => {
    try {
        const { num_empleado } = req.params;
        const yo = req.usuarioLogueado; // Obtenemos el gafete del usuario que hace la petición
        const periodo_anio = new Date().getFullYear();
        
        // --- 1. DETECTAR IDIOMA ---
        // Leemos el idioma que nos manda el frontend (por query param o header). Si no manda nada, usamos español por defecto.
        const lang = req.query.lang || req.headers['lang'] || 'es'; 

        // --- 2. DICCIONARIO DEL BACKEND ---
        const nombresCompetencias = {
            es: [
                "Confianza en sí mismo", "Flexibilidad y Adaptación al cambio", "Orientación a resultados",
                "Comunicación e interpersonal", "Trabajo en Equipo y colaboración", "Gestión de trabajo / Planeación", "Pensamiento Analítico"
            ],
            en: [
                "Self-confidence", "Flexibility and Adaptability to change", "Result orientation",
                "Communication and interpersonal skills", "Teamwork and collaboration", "Work management / Planning", "Analytical Thinking"
            ]
        };
        const listaNombres = nombresCompetencias[lang] ? nombresCompetencias[lang] : nombresCompetencias['es'];

        const pool = await getConnection();
        
        // --- 3. VALIDACIÓN DE SEGURIDAD ---
        if (yo.numero_empleado !== num_empleado) {
            if (!yo.es_admin && !yo.es_rh) {
                const validacion = await pool.request()
                    .input('emp_id', sql.VarChar, num_empleado)
                    .input('mi_id', sql.VarChar, yo.numero_empleado)
                    .query(`
                        SELECT numero_empleado 
                        FROM Empleados 
                        WHERE numero_empleado = @emp_id 
                        AND jefe_inmediato_id = @mi_id
                    `);

                if (validacion.recordset.length === 0) {
                    return res.status(403).json({ error: 'Acceso denegado. Este colaborador no pertenece a tu equipo.' });
                }
            }
        }
        
        // --- 4. CONSULTAS A BD ---
        const resultEmpleado = await pool.request()
            .input('num_empleado', sql.VarChar, num_empleado)
            .input('periodo_anio', sql.Int, periodo_anio)
            .query(`SELECT e.numero_empleado, e.nombre_completo, e.puesto, e.departamento, eva.id_evaluacion, 
                           eva.fase_actual, 
                           eva.comentarios_seguimiento,
                           eva.comentario_retos, eva.comentario_funcionales, eva.comentario_competencias,
                           eva.calificacion_final, 
                           eva.total_reto, eva.total_funcional, eva.total_competencias, 
                           eva.dnc_cursos, eva.dnc_acompanamiento,
                           eva.notasPrivadas, eva.periodo_anio,
                           eva.disciplina_retardos, eva.disciplina_faltas
                    FROM Empleados e 
                    INNER JOIN Evaluaciones_Anuales eva ON e.numero_empleado = eva.numero_empleado 
                    WHERE e.numero_empleado = @num_empleado AND eva.periodo_anio = @periodo_anio`);

        if (resultEmpleado.recordset.length === 0) return res.status(404).json({ mensaje: 'No hay evaluación activa.' });

        const id_evaluacion = resultEmpleado.recordset[0].id_evaluacion;

        const resultRetos = await pool.request().input('id_eval', sql.Int, id_evaluacion).query(`SELECT * FROM Objetivos_Reto WHERE id_evaluacion = @id_eval`);
        const resultFunciones = await pool.request().input('id_eval', sql.Int, id_evaluacion).query(`SELECT * FROM Funciones_Puesto WHERE id_evaluacion = @id_eval`);

        const resultCompetencias = await pool.request()
            .input('num_empleado', sql.VarChar, num_empleado)
            .query(`SELECT comp_1, comp_2, comp_3, comp_4, comp_5, comp_6, comp_7 FROM Evaluacion_Competencias WHERE numero_empleado = @num_empleado`);

        // --- 5. ARMAR COMPETENCIAS CON EL IDIOMA CORRECTO ---
        let arregloCompetencias = [];
        if (resultCompetencias.recordset.length > 0) {
            const comps = resultCompetencias.recordset[0];
            arregloCompetencias = [
                { descripcion_competencia: listaNombres[0], calificacion_obtenida: comps.comp_1 || 0 },
                { descripcion_competencia: listaNombres[1], calificacion_obtenida: comps.comp_2 || 0 },
                { descripcion_competencia: listaNombres[2], calificacion_obtenida: comps.comp_3 || 0 },
                { descripcion_competencia: listaNombres[3], calificacion_obtenida: comps.comp_4 || 0 },
                { descripcion_competencia: listaNombres[4], calificacion_obtenida: comps.comp_5 || 0 },
                { descripcion_competencia: listaNombres[5], calificacion_obtenida: comps.comp_6 || 0 },
                { descripcion_competencia: listaNombres[6], calificacion_obtenida: comps.comp_7 || 0 }
            ];
        }

        res.status(200).json({
            empleado: resultEmpleado.recordset[0],
            evaluacion: resultEmpleado.recordset[0],
            objetivos: resultRetos.recordset,
            funciones: resultFunciones.recordset,
            competencias: arregloCompetencias
        });
    } catch (error) { 
        res.status(500).json({ mensaje: 'Error BD' }); 
    }
};

const getTotalesAnuales = async (req, res) => {
    try {
        const request = await getConnection().then(pool => pool.request());
        request.input('numero_empleado', sql.VarChar, req.params.emp);
        
        const query = `
            SELECT TOP 1
                ea.total_reto, 
                ea.total_funcional, 
                ea.total_competencias,
                ec.comp_1, ec.comp_2, ec.comp_3, ec.comp_4, ec.comp_5, ec.comp_6, ec.comp_7
            FROM Evaluaciones_Anuales ea
            LEFT JOIN Evaluacion_Competencias ec 
                ON LTRIM(RTRIM(ea.numero_empleado)) = LTRIM(RTRIM(ec.numero_empleado))
            WHERE LTRIM(RTRIM(ea.numero_empleado)) = @numero_empleado
            ORDER BY ea.id_evaluacion DESC
        `;
        
        const result = await request.query(query);
        
        if(result.recordset.length > 0) {
            const fila = result.recordset[0];
            const paqueteFinal = {
                total_reto: fila.total_reto || 0,
                total_funcional: fila.total_funcional || 0,
                total_competencias: fila.total_competencias || 0,
                comp_1: fila.comp_1 || 0, comp_2: fila.comp_2 || 0, comp_3: fila.comp_3 || 0,
                comp_4: fila.comp_4 || 0, comp_5: fila.comp_5 || 0, comp_6: fila.comp_6 || 0,
                comp_7: fila.comp_7 || 0
            };
            res.json(paqueteFinal);
        } else {
            res.status(404).json({ error: "No se encontró al empleado" });
        }
    } catch (error) {
        res.status(500).json({ error: "Error del servidor" });
    }
};


const guardarCampoGenerico = async (req, res) => {
    const { numero_empleado, num_jefe, columna_a_actualizar, calificacion } = req.body;
    
    try {
        const pool = await getConnection();
        const request = pool.request(); 
        
        request.input('num', sql.VarChar, numero_empleado);
        request.input('jefe', sql.VarChar, num_jefe);

        if (typeof calificacion === 'number') {
            request.input('calif', sql.Decimal(5,2), calificacion);
        } else {
            request.input('calif', sql.NVarChar(sql.MAX), calificacion);
        }
        
        const resultado = await request.query(`
            UPDATE Evaluaciones_Anuales 
            SET ${columna_a_actualizar} = @calif 
            WHERE numero_empleado = @num 
            AND numero_empleado IN (
                SELECT numero_empleado FROM Empleados WHERE jefe_inmediato_id = @jefe
            )
        `);
        
        if (resultado.rowsAffected[0] === 0) {
            return res.status(403).json({ error: "Acceso denegado. Este empleado no te pertenece." });
        }
        
        res.status(200).json({ mensaje: `Dato guardado correctamente en ${columna_a_actualizar}.` });
    } catch (error) { 
        res.status(500).json({ error: "Error en la Base de Datos" }); 
    }
};

// ==========================================
// GUARDAR COMPETENCIAS
// ==========================================
const guardarF3 = async (req, res) => {
    const { numero_empleado, num_jefe, total, c1, c2, c3, c4, c5, c6, c7 } = req.body;
    
    try {
        const pool = await getConnection();
        const request = pool.request();
        
        request.input('numero_empleado', sql.VarChar, numero_empleado);
        request.input('jefe', sql.VarChar, num_jefe);
        request.input('total', sql.Decimal(5,2), total);
        request.input('c1', sql.Int, c1); request.input('c2', sql.Int, c2);
        request.input('c3', sql.Int, c3); request.input('c4', sql.Int, c4);
        request.input('c5', sql.Int, c5); request.input('c6', sql.Int, c6);
        request.input('c7', sql.Int, c7);

        const query = `
            UPDATE Evaluaciones_Anuales 
            SET total_competencias = @total
            WHERE numero_empleado = @numero_empleado
            AND numero_empleado IN (SELECT numero_empleado FROM Empleados WHERE jefe_inmediato_id = @jefe);

            IF @@ROWCOUNT = 0
            BEGIN
                THROW 50000, 'Acceso denegado. El empleado no te pertenece.', 1;
            END

            IF EXISTS (SELECT 1 FROM Evaluacion_Competencias WHERE numero_empleado = @numero_empleado)
            BEGIN
                UPDATE Evaluacion_Competencias
                SET comp_1 = @c1, comp_2 = @c2, comp_3 = @c3, comp_4 = @c4, 
                    comp_5 = @c5, comp_6 = @c6, comp_7 = @c7
                WHERE numero_empleado = @numero_empleado;
            END
            ELSE
            BEGIN
                INSERT INTO Evaluacion_Competencias (numero_empleado, comp_1, comp_2, comp_3, comp_4, comp_5, comp_6, comp_7)
                VALUES (@numero_empleado, @c1, @c2, @c3, @c4, @c5, @c6, @c7);
            END
        `;
        
        await request.query(query);
        res.status(200).json({ mensaje: "Competencias guardadas exitosamente." });
    } catch (error) {
        if (error.number === 50000) {
            return res.status(403).json({ error: error.message });
        }
        res.status(500).json({ error: "Error al guardar el formato 3" });
    }
};

// ==========================================
// CALCULAR TOTAL 
// ==========================================
const calcularTotalAnual = async (req, res) => {
    try {
        const num_empleado = req.params.num_empleado;
        const request = await getConnection().then(pool => pool.request());
        
        const result = await request
            .input('num_empleado', sql.VarChar, num_empleado)
            .query(`SELECT id_evaluacion, total_reto, total_funcional, total_competencias 
                    FROM Evaluaciones_Anuales 
                    WHERE numero_empleado = @num_empleado`);
        
        if (result.recordset.length === 0) {
            return res.status(404).json({ mensaje: 'No se encontró el expediente.' });
        }

        const datosEvaluacion = result.recordset[0];
        const puntos_reto = (datosEvaluacion.total_reto || 0) * 0.30;
        const puntos_funcional = (datosEvaluacion.total_funcional || 0) * 0.40;
        const puntos_competencias = (datosEvaluacion.total_competencias || 0) * 0.30;
        
        const calificacion_final = puntos_reto + puntos_funcional + puntos_competencias;

        await request
            .input('calificacion_final', sql.Decimal(5,2), calificacion_final)
            .input('id_evaluacion', sql.Int, datosEvaluacion.id_evaluacion)
            .query(`
                UPDATE Evaluaciones_Anuales 
                SET calificacion_final = @calificacion_final,
                    fase_actual = 'Revision Final'
                WHERE id_evaluacion = @id_evaluacion
            `);

        res.status(200).json({ 
            mensaje: 'Cálculo finalizado exitosamente',
            calificacion_final: calificacion_final.toFixed(2)
        });

    } catch (error) {
        res.status(500).json({ mensaje: 'Error al calcular la evaluación', detalle: error.message });
    }
};

// ==========================================
// GUARDAR TEXTOS DNC (FORMATO 5)
// ==========================================
const guardarF5 = async (req, res) => {
    const { numero_empleado, dnc_cursos, dnc_acompanamiento } = req.body;
    
    try {
        const pool = await getConnection();
        await pool.request()
            .input('num', sql.VarChar, numero_empleado)
            .input('cursos', sql.NVarChar(sql.MAX), dnc_cursos)
            .input('acompanamiento', sql.NVarChar(sql.MAX), dnc_acompanamiento)
            .input('periodo', sql.Int, new Date().getFullYear())
            .query(`
                UPDATE Evaluaciones_Anuales 
                SET dnc_cursos = @cursos, 
                    dnc_acompanamiento = @acompanamiento 
                WHERE numero_empleado = @num AND periodo_anio = @periodo
            `);
            
        res.status(200).json({ mensaje: 'Textos del Formato 5 guardados con éxito' });
    } catch (error) {
        res.status(500).json({ error: "Error al guardar los textos de capacitación" });
    }
};

// ==========================================
// FINALIZAR EXPEDIENTE
// ==========================================
const finalizarExpediente = async (req, res) => {
    try {
        const { numero_empleado } = req.body;
        const request = await getConnection().then(pool => pool.request());
        
        await request
            .input('num', sql.VarChar, numero_empleado)
            .query(`
                UPDATE Evaluaciones_Anuales 
                SET fase_actual = 'Completado' 
                WHERE numero_empleado = @num AND periodo_anio = YEAR(GETDATE())
            `);
            
        res.status(200).json({ mensaje: 'Evaluación finalizada con éxito.' });
    } catch (error) {
        res.status(500).json({ error: "Error al actualizar la base de datos" });
    }
};

// ==========================================
// GUARDAR PLANEACIÓN (Retos o Funciones)
// ==========================================
const guardarPlaneacion = async (req, res) => {
    try {
        const { num_empleados, retos, funciones, objetivos } = req.body;
        const periodo_anio = new Date().getFullYear();
        const pool = await getConnection();

        for (const num_empleado of num_empleados) {
            
            let checkEval = await pool.request()
                .input('num_empleado', sql.VarChar, num_empleado)
                .input('periodo', sql.Int, periodo_anio)
                .query(`SELECT id_evaluacion FROM Evaluaciones_Anuales WHERE numero_empleado = @num_empleado AND periodo_anio = @periodo`);

            let id_evaluacion;

            if (checkEval.recordset.length > 0) {
                id_evaluacion = checkEval.recordset[0].id_evaluacion;
            } else {
                let resultEval = await pool.request()
                    .input('num_empleado', sql.VarChar, num_empleado)
                    .input('periodo', sql.Int, periodo_anio)
                    .input('fase', sql.VarChar, 'Planeacion')
                    .query(`INSERT INTO Evaluaciones_Anuales (numero_empleado, periodo_anio, fase_actual) OUTPUT INSERTED.id_evaluacion VALUES (@num_empleado, @periodo, @fase)`);
                id_evaluacion = resultEval.recordset[0].id_evaluacion;
            }

            if (objetivos && objetivos.length > 0) {
                
                const tipo = objetivos[0].categoria;

                if (tipo === 'De Reto') {
                    await pool.request().input('id_eval', sql.Int, id_evaluacion).query(`DELETE FROM Objetivos_Reto WHERE id_evaluacion = @id_eval`);
                    
                    for (const obj of objetivos) {
                        await pool.request()
                            .input('id_eval', sql.Int, id_evaluacion)
                            .input('cat', sql.VarChar, 'Reto')
                            .input('desc', sql.VarChar, obj.descripcion)
                            .input('kpi', sql.VarChar, obj.kpi)
                            .input('peso', sql.Int, obj.peso)
                            .query(`INSERT INTO Objetivos_Reto (id_evaluacion, categoria, descripcion, kpi_medicion, peso_porcentual) VALUES (@id_eval, @cat, @desc, @kpi, @peso)`);
                    }
                } 
                else if (tipo === 'Funcional') {
                    await pool.request().input('id_eval', sql.Int, id_evaluacion).query(`DELETE FROM Funciones_Puesto WHERE id_evaluacion = @id_eval`);
                    
                    for (const obj of objetivos) {
                        await pool.request()
                            .input('id_eval', sql.Int, id_evaluacion)
                            .input('desc', sql.VarChar, obj.descripcion)
                            .query(`INSERT INTO Funciones_Puesto (id_evaluacion, descripcion_funcion) VALUES (@id_eval, @desc)`);
                    }
                }
            }

            if (retos && retos.length > 0) {
                await pool.request().input('id_eval', sql.Int, id_evaluacion).query(`DELETE FROM Objetivos_Reto WHERE id_evaluacion = @id_eval`);
                for (const reto of retos) {
                    await pool.request().input('id_eval', sql.Int, id_evaluacion).input('cat', sql.VarChar, 'Reto').input('desc', sql.VarChar, reto.descripcion).input('kpi', sql.VarChar, reto.kpi).input('peso', sql.Int, reto.peso)
                        .query(`INSERT INTO Objetivos_Reto (id_evaluacion, categoria, descripcion, kpi_medicion, peso_porcentual) VALUES (@id_eval, @cat, @desc, @kpi, @peso)`);
                }
            }
            if (funciones && funciones.length > 0) {
                await pool.request().input('id_eval', sql.Int, id_evaluacion).query(`DELETE FROM Funciones_Puesto WHERE id_evaluacion = @id_eval`);
                for (const func of funciones) {
                    await pool.request().input('id_eval', sql.Int, id_evaluacion).input('desc', sql.VarChar, func.descripcion)
                        .query(`INSERT INTO Funciones_Puesto (id_evaluacion, descripcion_funcion) VALUES (@id_eval, @desc)`);
                }
            }
        }
        
        res.status(201).json({ mensaje: 'Planeación completa guardada correctamente.' });
    } catch (error) { 
        res.status(500).json({ mensaje: 'Error al insertar en la base de datos.' }); 
    }
};

// ==========================================
// GUARDAR SEGUIMIENTO (Minuta Semestral)
// ==========================================
const guardarSeguimiento = async (req, res) => {
    try {
        const { 
            num_empleado, 
            comentario_retos, 
            comentario_funcionales, 
            comentario_competencias, 
            notasPrivadas 
        } = req.body;
        const periodo_anio = new Date().getFullYear();
        const pool = await getConnection();

        await pool.request()
            .input('num_empleado', sql.VarChar, num_empleado)
            .input('periodo', sql.Int, periodo_anio)
            .input('retos', sql.VarChar, comentario_retos || null)
            .input('funcionales', sql.VarChar, comentario_funcionales || null)
            .input('competencias', sql.VarChar, comentario_competencias || null)
            .input('notasPrivadas', sql.VarChar, notasPrivadas || null)
            .query(`
                UPDATE Evaluaciones_Anuales 
                SET comentario_retos = @retos,
                    comentario_funcionales = @funcionales,
                    comentario_competencias = @competencias,
                    notasPrivadas = @notasPrivadas,
                    fase_actual = 'Revision Final'
                WHERE numero_empleado = @num_empleado AND periodo_anio = @periodo
            `);
        res.status(200).json({ mensaje: 'Seguimiento guardado correctamente.' });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error interno' });
    }
};

// ==========================================
// GUARDAR INDIVIDUAL (F1 y F2)
// ==========================================
const guardarFuncionIndividual = async (req, res) => {
    const { id_funcion, calificacion } = req.body;
    try {
        const pool = await getConnection();
        await pool.request().input('id', sql.Int, id_funcion).input('calif', sql.Int, calificacion)
            .query(`UPDATE Funciones_Puesto SET calificacion_obtenida = @calif WHERE id_funcion = @id`);
        res.status(200).json({ success: true, mensaje: 'Función guardada' });
    } catch (error) { res.status(500).json({ success: false, error: 'Error del servidor' }); }
};

const guardarObjetivoIndividual = async (req, res) => {
    const { id_objetivo, logro_porcentual, comentarios } = req.body;
    try {
        const pool = await getConnection();
        await pool.request().input('id', sql.Int, id_objetivo).input('logro', sql.Int, logro_porcentual).input('comentarios', sql.VarChar, comentarios)
            .query(`UPDATE Objetivos_Reto SET logro_porcentual = @logro, comentarios = @comentarios WHERE id_objetivo = @id`);
        res.status(200).json({ success: true, mensaje: 'Objetivo guardado' });
    } catch (error) { res.status(500).json({ success: false, error: 'Error del servidor' }); }
};

module.exports = {
    getExpediente,
    getTotalesAnuales,
    guardarCampoGenerico,
    guardarF3,
    calcularTotalAnual,
    guardarF5,
    finalizarExpediente,
    guardarPlaneacion,     
    guardarSeguimiento,     
    guardarFuncionIndividual, 
    guardarObjetivoIndividual  
};