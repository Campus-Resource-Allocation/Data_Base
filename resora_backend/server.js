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

// ✅ Main Schedule Module
const schedule_routes = require('./src/routes/schedule_routes');
app.use('/schedule', schedule_routes);

// ---------------- ERROR HANDLER (OPTIONAL BUT GOOD) ----------------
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