const express = require('express');
require('dotenv').config();

const sequelize = require('./config/db_config');

const app = express();

// ---------------- MIDDLEWARE ----------------
app.use(express.json());

// ---------------- ROOT ----------------
app.get('/', (req, res) => {
  res.send('API running 🚀');
});

// ---------------- ROUTES ----------------

// ✅ Schedule Module
const schedule_routes = require('./src/routes/schedule_routes');
app.use('/schedule', schedule_routes);

// ✅ Timetable Upload (ADD THIS)
const timetable_routes = require('./src/routes/timetable_routes');
app.use('/timetable', timetable_routes);

// (OPTIONAL - future)
// const auth_routes = require('./src/routes/auth_routes');
// app.use('/auth', auth_routes);

// ---------------- ERROR HANDLER ----------------
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// ---------------- SERVER START ----------------
const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('DB Connected ✅');

    const PORT = process.env.PORT || 3000;

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT} 🚀`);
    });

  } catch (err) {
    console.error('DB Connection Failed ❌:', err.message);
    process.exit(1);
  }
};

startServer();