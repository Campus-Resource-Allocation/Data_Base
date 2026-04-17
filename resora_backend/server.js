const express = require('express');
require('dotenv').config({ 
    path: '/home/subhan/All/FAST/4th_semes/Projects/DB_project/Backend/resora_backend/.env' 
});
const sequelize = require("./config/db_config");

const app = express();

// Middleware - MUST come BEFORE routes
app.use(express.json());

// Root route
app.get("/", (req, res) => {
  res.send("API running 🚀");
});

// Admin routes
const admin_routes = require("./src/routes/admin_routes");
app.use("/admins", admin_routes);

// Start server AFTER DB connection
const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log("DB Connected ✅");

    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT} 🚀`);
    });

  } catch (err) {
    console.error("DB Connection Failed ❌:", err.message);
    process.exit(1);
  }
};

startServer();