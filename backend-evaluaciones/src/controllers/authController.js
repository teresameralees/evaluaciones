const { sql, getConnection } = require('../config/db');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// ==========================================
// 1. LOGIN 
// ==========================================
const login = async (req, res) => {
    try {
        const { numero_empleado, password } = req.body;

        if (!numero_empleado || !password) {
            return res.status(400).json({ mensaje: 'Por favor, ingresa tu número de empleado y contraseña.' });
        }

        const pool = await getConnection();
        
        const resultado = await pool.request()
            .input('numero_empleado', sql.VarChar, numero_empleado)
            .query(`SELECT numero_empleado, nombre_completo, puesto, departamento, jefe_inmediato_id, 
                           password, es_jefe, es_rh, es_admin, requiere_cambio_password 
                    FROM Empleados 
                    WHERE numero_empleado = @numero_empleado`);

        const usuario = resultado.recordset[0];
        if (!usuario) {
            return res.status(401).json({ mensaje: 'Credenciales incorrectas. Verifica tus datos.' });
        }

        const passwordValida = await bcrypt.compare(password, usuario.password);
        
        if (!passwordValida) {
            return res.status(401).json({ mensaje: 'Credenciales incorrectas. Verifica tus datos.' });
        }

        if (usuario.requiere_cambio_password === true || usuario.requiere_cambio_password === 1) {
            return res.status(403).json({ 
                requiereCambio: true, 
                mensaje: "Debes cambiar tu contraseña" 
            });
        }

        const token = jwt.sign(
            { 
                numero_empleado: usuario.numero_empleado,
                nombre: usuario.nombre_completo,
                puesto: usuario.puesto,
                departamento: usuario.departamento,
                tiene_jefe: usuario.jefe_inmediato_id ? true : false,
                es_jefe: usuario.es_jefe,
                es_rh: usuario.es_rh,
                es_admin: usuario.es_admin,
                id_planta: usuario.id_planta
            }, 
            process.env.JWT_SECRET, 
            { expiresIn: '10h' } 
        );

        res.status(200).json({
            mensaje: 'Inicio de sesión exitoso',
            token: token,
            usuario: {
                numero_empleado: usuario.numero_empleado,
                nombre: usuario.nombre_completo,
                puesto: usuario.puesto,
                departamento: usuario.departamento,
                tiene_jefe: usuario.jefe_inmediato_id ? true : false,
                es_jefe: usuario.es_jefe,
                es_rh: usuario.es_rh,
                es_admin: usuario.es_admin
            }
        });

    } catch (error) {
        res.status(500).json({ mensaje: 'Error interno del servidor' });
    }
};

// ==========================================
// 2. CAMBIO FORZADO (Primera vez que entran)
// ==========================================
const cambiarPasswordForzado = async (req, res) => {
    const { numero_empleado, nueva_password } = req.body;

    if (!numero_empleado || !nueva_password) {
        return res.status(400).json({ error: "Faltan datos." });
    }

    try {
        const salt = await bcrypt.genSalt(10);
        const password_hash_nuevo = await bcrypt.hash(nueva_password, salt);

        const pool = await getConnection();
        
        await pool.request()
            .input('num', sql.VarChar, numero_empleado)
            .input('pass', sql.VarChar, password_hash_nuevo)
            .query(`
                UPDATE Empleados 
                SET password = @pass, requiere_cambio_password = 0 
                WHERE numero_empleado = @num
            `);

        res.status(200).json({ mensaje: "Contraseña actualizada con éxito. Ya puedes iniciar sesión." });
    } catch (error) {
        res.status(500).json({ error: "Error en el servidor." });
    }
};

// ==========================================
// LEVANTAR TICKET DE RECUPERACIÓN (Desde el Login)
// ==========================================
const solicitarRecuperacionTickets = async (req, res) => {
    const { numero_empleado } = req.body;

    try {
        const pool = await getConnection();
        
        const existe = await pool.request()
            .input('num', sql.VarChar, numero_empleado)
            .query('SELECT numero_empleado FROM Empleados WHERE numero_empleado = @num');

        if (existe.recordset.length === 0) {
            return res.status(200).json({ mensaje: "Si el empleado existe, RH recibirá la solicitud." });
        }

        await pool.request()
            .input('num', sql.VarChar, numero_empleado)
            .query(`UPDATE Empleados SET solicito_recuperacion = 1 WHERE numero_empleado = @num`);

        res.status(200).json({ mensaje: "Solicitud enviada al panel de Recursos Humanos." });

    } catch (error) {
        res.status(500).json({ error: "Error en el servidor." });
    }
};


module.exports = { login, cambiarPasswordForzado, solicitarRecuperacionTickets };