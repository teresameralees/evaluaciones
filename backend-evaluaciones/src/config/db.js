const sql = require('mssql');
require('dotenv').config();

const dbConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER, 
    database: process.env.DB_NAME,
    options: {
        encrypt: false, 
        trustServerCertificate: true 
    }
};

let poolPromise;

const getConnection = async () => {
    if (!poolPromise) {
        poolPromise = sql.connect(dbConfig)
            .then(pool => {
                return pool;
            })
            .catch(err => {
                console.error(err);
                poolPromise = null;
                throw err;
            });
    }
    return poolPromise;
};

module.exports = { sql, getConnection };