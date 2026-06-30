const { getConnection, sql } = require('../config/db');
const bcrypt = require('bcryptjs'); 

// ==========================================
// CREAR NUEVO USUARIO 
// ==========================================
   // ==========================================
// CREAR USUARIO
// ==========================================
const crearUsuario = async (req, res) => {
    try {
        const { 
            numero_empleado, nombre_completo, puesto, departamento, 
            jefe_inmediato_id, es_jefe, es_rh, es_admin, id_planta
        } = req.body; 

        if (!numero_empleado || !nombre_completo) {
            return res.status(400).json({ error: "Faltan campos obligatorios" });
        }

        // Clave temporal
        const passwordAleatoria = `GeNI-${Math.floor(10000 + Math.random() * 90000)}!`;
        const salt = await bcrypt.genSalt(10);
        const password_hash = await bcrypt.hash(passwordAleatoria, salt);

        const jefeIdReal = (jefe_inmediato_id && jefe_inmediato_id.trim() !== '') ? jefe_inmediato_id : null;
        
        // CORRECCIÓN: Convertir explícitamente a entero (o null si viene vacío)
        const plantaIdReal = (id_planta && id_planta !== '') ? parseInt(id_planta) : null;

        const pool = await getConnection();
        const existe = await pool.request()
            .input('num', sql.VarChar, numero_empleado)
            .query('SELECT numero_empleado FROM Empleados WHERE numero_empleado = @num');
            
        if (existe.recordset.length > 0) {
            return res.status(400).json({ error: "Este número de empleado ya está registrado" });
        }

        await pool.request()
            .input('numero_empleado', sql.VarChar, numero_empleado)
            .input('nombre_completo', sql.VarChar, nombre_completo)
            .input('puesto', sql.VarChar, puesto)
            .input('departamento', sql.VarChar, departamento)
            .input('jefe_inmediato_id', sql.VarChar, jefeIdReal)
            .input('password', sql.VarChar, password_hash)
            .input('es_jefe', sql.Bit, es_jefe ? 1 : 0)
            .input('es_rh', sql.Bit, es_rh ? 1 : 0)
            .input('es_admin', sql.Bit, es_admin ? 1 : 0)
            .input('id_planta', sql.Int, plantaIdReal) // <-- CORREGIDO A sql.Int
            .query(`
                INSERT INTO Empleados 
                (numero_empleado, nombre_completo, puesto, departamento, jefe_inmediato_id, password, es_jefe, es_rh, es_admin, requiere_cambio_password, solicito_recuperacion, id_planta)
                VALUES 
                (@numero_empleado, @nombre_completo, @puesto, @departamento, @jefe_inmediato_id, @password, @es_jefe, @es_rh, @es_admin, 1, 0, @id_planta)
            `);

        res.status(201).json({ 
            mensaje: "Usuario creado exitosamente",
            password_generada: passwordAleatoria 
        });

    } catch (error) {
        console.error("Error al crear usuario:", error);
        res.status(500).json({ error: "Error interno del servidor al crear usuario" });
    }
};

// ==========================================
// Obtener todos los usuarios
// ==========================================
const obtenerUsuarios = async (req, res) => {
    try {
        const pool = await getConnection();
        const result = await pool.request().query(`
            SELECT numero_empleado, nombre_completo, puesto, departamento, 
                   es_jefe, es_rh, es_admin 
            FROM Empleados
        `);
        res.status(200).json(result.recordset);
    } catch (error) {
        res.status(500).json({ mensaje: "Error al cargar la lista de usuarios." });
    }
};

// ==========================================
// ACTUALIZAR: Modificar un usuario existente
// ==========================================
const actualizarUsuario = async (req, res) => {
    const { num_empleado } = req.params;
    const { nombre_completo, puesto, departamento, es_jefe, es_rh, es_admin, id_planta } = req.body;
    
    try {
        const pool = await getConnection();
        
        // CORRECCIÓN: Convertir explícitamente a entero (o null si viene vacío)
        const plantaIdReal = (id_planta && id_planta !== '') ? parseInt(id_planta) : null;

        await pool.request()
            .input('num', sql.VarChar, num_empleado)
            .input('nombre', sql.VarChar, nombre_completo)
            .input('puesto', sql.VarChar, puesto)
            .input('depto', sql.VarChar, departamento)
            .input('id_planta', sql.Int, plantaIdReal) // <-- CORREGIDO A sql.Int
            .input('jefe', sql.Bit, es_jefe)
            .input('rh', sql.Bit, es_rh)
            .input('admin', sql.Bit, es_admin)
            .query(`
                UPDATE Empleados 
                SET nombre_completo = @nombre, 
                    puesto = @puesto, 
                    departamento = @depto, 
                    es_jefe = @jefe, 
                    es_rh = @rh, 
                    es_admin = @admin,
                    id_planta = @id_planta  /* <-- ¡AQUÍ FALTABA ESTO! */
                WHERE numero_empleado = @num
            `);
            
        res.status(200).json({ mensaje: "Usuario actualizado correctamente." });
    } catch (error) {
        console.error("Error al actualizar usuario:", error);
        res.status(500).json({ mensaje: "Error al actualizar el usuario." });
    }
};

// ==========================================
//  ELIMINAR: Borrar un usuario
// ==========================================
const eliminarUsuario = async (req, res) => {
    const { num_empleado } = req.params;
    try {
        const pool = await getConnection();
        await pool.request()
            .input('num', sql.VarChar, num_empleado)
            .query(`DELETE FROM Empleados WHERE numero_empleado = @num`);
            
        res.status(200).json({ mensaje: "Usuario eliminado del sistema." });
    } catch (error) {
        res.status(500).json({ mensaje: "No se puede eliminar porque tiene evaluaciones ligadas." });
    }
};

// ==========================================
// OBTENER TICKETS DE RECUPERACIÓN
// ==========================================
const obtenerSolicitudesPassword = async (req, res) => {
    try {
        const pool = await getConnection();
        const result = await pool.request().query(`
            SELECT numero_empleado, nombre_completo, departamento 
            FROM Empleados 
            WHERE solicito_recuperacion = 1
        `);
        res.status(200).json(result.recordset);
    } catch (error) {
        res.status(500).json({ error: "Error al cargar las solicitudes." });
    }
};

// ==========================================
// RESETEAR CONTRASEÑA MANUALMENTE (Por RH/Admin)
// ==========================================
const resetearPassword = async (req, res) => {
    const { num_empleado } = req.params;

    try {
        const passwordAleatoria = `GeNI-${Math.floor(10000 + Math.random() * 90000)}!`;
        const salt = await bcrypt.genSalt(10);
        const password_hash = await bcrypt.hash(passwordAleatoria, salt);

        const pool = await getConnection();
        
        await pool.request()
            .input('num', sql.VarChar, num_empleado) 
            .input('pass', sql.VarChar, password_hash)
            .query(`
                UPDATE Empleados 
                SET password = @pass, 
                    requiere_cambio_password = 1,
                    solicito_recuperacion = 0
                WHERE numero_empleado = @num
            `);

        res.status(200).json({ 
            mensaje: "Contraseña reseteada con éxito",
            password_generada: passwordAleatoria 
        });

    } catch (error) {
        res.status(500).json({ error: "Error en el servidor al resetear la contraseña" });
    }
};

const obtenerPlantas = async (req, res) => {
    try {
        const pool = await getConnection();
        const result = await pool.request().query('SELECT id_planta, nombre_planta FROM Catalogo_Plantas ORDER BY nombre_planta');
        res.status(200).json(result.recordset);
    } catch (error) {
        console.error("Error al obtener plantas:", error);
        res.status(500).json({ mensaje: 'Error al obtener el catálogo de plantas' });
    }
};

const agregarPlanta = async (req, res) => {
    try {
        const { nombre_planta } = req.body;
        
        if (!nombre_planta) {
            return res.status(400).json({ mensaje: "El nombre de la planta es requerido" });
        }

        const pool = await getConnection();
        await pool.request()
            .input('nombre', sql.VarChar, nombre_planta)
            .query('INSERT INTO Catalogo_Plantas (nombre_planta) VALUES (@nombre)');
            
        res.status(201).json({ mensaje: 'Planta agregada correctamente' });
    } catch (error) {
        console.error("Error al agregar planta:", error);
        res.status(500).json({ mensaje: 'Error al crear la nueva planta' });
    }
};
const editarPlanta = async (req, res) => {
    try {
        const { id_planta } = req.params;
        const { nuevo_nombre } = req.body;

        if (!nuevo_nombre) {
            return res.status(400).json({ mensaje: "El nuevo nombre de la planta es requerido" });
        }

        const pool = await getConnection();
        const resultado = await pool.request()
            .input('id', sql.Int, id_planta)
            .input('nombre', sql.VarChar, nuevo_nombre.trim())
            .query(`UPDATE Catalogo_Plantas 
                    SET nombre_planta = @nombre 
                    WHERE id_planta = @id`);

        if (resultado.rowsAffected[0] === 0) {
            return res.status(404).json({ mensaje: "Planta no encontrada" });
        }

        res.status(200).json({ mensaje: "Planta actualizada correctamente" });
    } catch (error) {
        console.error("Error al editar planta:", error);
        res.status(500).json({ mensaje: "Error interno al actualizar la planta" });
    }
};

const eliminarPlanta = async (req, res) => {
    try {
        const { id_planta } = req.params;

        const pool = await getConnection();

        // VALIDACIÓN DE SEGURIDAD CRÍTICA: Verificar si hay empleados asignados a esta planta antes de borrarla
        const verificacion = await pool.request()
            .input('id', sql.Int, id_planta)
            .query('SELECT COUNT(*) AS total FROM Empleados WHERE id_planta = @id');

        if (verificacion.recordset[0].total > 0) {
            return res.status(400).json({ 
                mensaje: "No se puede eliminar la planta porque existen empleados asociados a ella. Reasigna a los empleados primero." 
            });
        }

        const resultado = await pool.request()
            .input('id', sql.Int, id_planta)
            .query('DELETE FROM Catalogo_Plantas WHERE id_planta = @id');

        if (resultado.rowsAffected[0] === 0) {
            return res.status(404).json({ mensaje: "Planta no encontrada" });
        }

        res.status(200).json({ mensaje: "Planta eliminada correctamente" });
    } catch (error) {
        console.error("Error al eliminar planta:", error);
        res.status(500).json({ mensaje: "Error interno al eliminar la planta" });
    }
};

module.exports = {
    crearUsuario,
    obtenerUsuarios,
    actualizarUsuario,
    eliminarUsuario,
    resetearPassword,
    obtenerSolicitudesPassword,
    obtenerPlantas,
    agregarPlanta,
    editarPlanta,
    eliminarPlanta
};