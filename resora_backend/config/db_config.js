const sql = require('mssql');
const path = require('path');
require('dotenv').config({ 
    path: path.join(__dirname, '..', '.env') 
});
const config = {
    server: 'localhost',
    database: 'Resora',
    user: 'sa',
    password: process.env.DB_PASSWORD,
    // password: 'Subhan@06',
    port: 1433,
    options: {
        trustServerCertificate: true,
        encrypt: false
    }
};

const poolPromise = new sql.ConnectionPool(config)
    .connect()
    .then(pool => {
        console.log('✅ Connected to SQL Server');
        return pool;
    })
    .catch(err => {
        console.error('❌ Connection failed:', err.message);
        process.exit(1);
    });

module.exports = { sql, poolPromise };