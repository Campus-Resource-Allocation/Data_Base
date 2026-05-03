/**
 * Create Admin Script
 * Creates ONLY the admin user
 * Run this FIRST before uploading timetable
 */

const sql = require("mssql");
const bcrypt = require("bcrypt");
require('dotenv').config();

const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT),
  database: process.env.DB_NAME,
  options: {
    encrypt: true,
    trustServerCertificate: false
  }
};

async function createAdmin() {
  try {
    console.log("═══════════════════════════════════════");
    console.log("🔐 CREATING ADMIN USER");
    console.log("═══════════════════════════════════════\n");

    const pool = await sql.connect(dbConfig);
    
    console.log("🔐 Hashing password...");
    const passwordHash = await bcrypt.hash("12345678", 10);

    console.log("🗑️  Cleaning old admin data...\n");

    // Delete old admin if exists
    await pool.request().query(`
      DELETE FROM Users WHERE role = 'Admin';
    `);

    console.log("👤 Creating Admin user...");

    await pool.request().query(`
      INSERT INTO Users (name, email, password_hash, role, reference_id)
      VALUES ('Subhan', 'admin@resora.com', '${passwordHash}', 'Admin', 0)
    `);

    console.log("\n═══════════════════════════════════════");
    console.log("✅ ADMIN CREATED SUCCESSFULLY!");
    console.log("═══════════════════════════════════════");
    console.log("📧 Email:    admin@resora.com");
    console.log("🔑 Password: 12345678");
    console.log("═══════════════════════════════════════\n");

    console.log("📝 Next Steps:");
    console.log("   1. Start backend:  npm start");
    console.log("   2. Start frontend: npm start");
    console.log("   3. Login as admin");
    console.log("   4. Upload timetable Excel");
    console.log("   5. Run: node insert_students_tas.js\n");

    pool.close();
    process.exit(0);

  } catch (err) {
    console.error("\n❌ ERROR:", err.message);
    console.error(err);
    process.exit(1);
  }
}

createAdmin();