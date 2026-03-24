const { sql, poolPromise } = require('../../config/db_config');

const getUsers = async () => {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM Users');
    return result.recordset;
};

module.exports = { getUsers };