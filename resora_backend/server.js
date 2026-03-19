const express = require('express');
require('dotenv').config({ 
    path: '/home/subhan/All/FAST/4th_semes/Projects/DB_project/Backend/resora_backend/.env' 
});
const app = express();
app.use(express.json());

// Test route - get all departments
app.get('/departments', async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request()
            .query('SELECT * FROM Departments');
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(3000, () => {
    console.log('🚀 Server running on http://localhost:3000');
});