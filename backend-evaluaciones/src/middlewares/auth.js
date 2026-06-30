const jwt = require('jsonwebtoken');

const verificarGafete = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Acceso denegado. Gafete no proporcionado.' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, usuario) => {
        if (err) {
            return res.status(403).json({ error: 'Gafete inválido o caducado.' });
        }
        
        req.usuarioLogueado = usuario; 
        next(); 
    });
};
const verificarAdmin = (req, res, next) => {

    if (!req.usuarioLogueado || !req.usuarioLogueado.es_admin) {
        return res.status(403).json({ 
            error: "Acceso denegado. Esta acción es exclusiva para el perfil de Administrador." 
        });
    }
    

    next();
};

const verificarRH = (req, res, next) => {
    if (!req.usuarioLogueado || (!req.usuarioLogueado.es_rh && !req.usuarioLogueado.es_admin)) {
        return res.status(403).json({ 
            error: "Acceso denegado. Este módulo es exclusivo para el departamento de Recursos Humanos." 
        });
    }
    next();
};


const verificarJefe = (req, res, next) => {
    if (!req.usuarioLogueado || (!req.usuarioLogueado.es_jefe && !req.usuarioLogueado.es_admin)) {
        return res.status(403).json({ 
            error: "Acceso denegado. Se requieren permisos de Líder/Evaluador para realizar esta acción." 
        });
    }
    next();
};

module.exports =  { verificarGafete, verificarAdmin, verificarRH, verificarJefe};
