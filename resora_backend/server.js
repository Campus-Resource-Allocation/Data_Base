const express = require('express');
require('dotenv').config();

const sequelize = require('./config/db_config');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();

// ✅ CREATE UPLOADS DIRECTORY IF IT DOESN'T EXIST
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// ---------------- CORS MIDDLEWARE ----------------
// ---------------- CORS MIDDLEWARE ----------------
app.use(cors({
  origin: [
    'http://localhost:3001', 
    'http://localhost:5000',
    'https://resoraa.netlify.app'  // ✅ YE ADD KARO
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// ---------------- BODY PARSER ----------------
app.use(express.json());

// ---------------- ROOT ----------------
app.get('/', (req, res) => {
  res.send('API running 🚀');
});

// ---------------- ROUTES ----------------
const schedule_routes = require('./src/routes/schedule_routes');
app.use('/schedule', schedule_routes);

const timetable_routes = require('./src/routes/timetable_routes');
app.use('/timetable', timetable_routes);

const auth_routes = require('./src/routes/auth_routes');
app.use('/auth', auth_routes);

const admin_routes = require("./src/routes/admin_routes");
app.use("/admin", admin_routes);

const teacher_routes = require("./src/routes/teacher_routes");
app.use("/teacher", teacher_routes);

const ta_routes = require("./src/routes/ta_routes");
app.use("/ta", ta_routes);

const student_routes = require("./src/routes/student_routes");
app.use("/student", student_routes);

// ---------------- ERROR HANDLER ----------------
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// ---------------- SERVER START ----------------
const startServer = async () => {
  try {
    console.log('🔄 Attempting to connect to database...\n');
    
    await sequelize.authenticate();
    
    console.log('✅ DB Connected successfully!\n');

    const PORT = process.env.PORT || 3000;

    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🗄️  Database: ${process.env.DB_NAME} on ${process.env.DB_HOST}\n`);
    });

  } catch (err) {
    console.error('\n❌ Failed to start server!\n');
    console.error('🔍 Error Details:');
    console.error(`   ${err.message}\n`);
    
    // Specific error guidance
    if (err.message.includes('ENOTFOUND') || err.message.includes('getaddrinfo')) {
      console.error('💡 Database server not found!');
      console.error('   → Check DB_HOST in your .env file');
      console.error(`   → Current: ${process.env.DB_HOST}\n`);
    } else if (err.message.includes('Login failed')) {
      console.error('💡 Authentication failed!');
      console.error('   → Check DB_USER and DB_PASSWORD in .env');
      console.error(`   → User: ${process.env.DB_USER}\n`);
    } else if (err.message.includes('timeout')) {
      console.error('💡 Connection timeout!');
      console.error('   → Check Azure SQL Server firewall settings');
      console.error('   → Make sure your IP is whitelisted');
      console.error('   → Public access should be enabled\n');
    } else if (err.message.includes('Cannot open database')) {
      console.error('💡 Database not found!');
      console.error(`   → Database name: ${process.env.DB_NAME}`);
      console.error('   → Check if database exists on Azure\n');
    }
    
    console.error('📋 Full error:');
    console.error(err);
    console.error('\n');
    
    process.exit(1);
  }
};

startServer();