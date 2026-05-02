// =============================================
// FILE: data_entry.js
// Insert Admin, Students, and TAs into Users table
// Run this AFTER insert_all.js
// =============================================

const bcrypt = require("bcrypt");
const sql = require("mssql");
require("dotenv").config();

const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_HOST,
  database: process.env.DB_NAME,
  options: {
    encrypt: false,
    trustServerCertificate: true
  }
};

async function insertUsersData() {
  try {
    const pool = await sql.connect(dbConfig);

    // =====================================
    // 1. DELETE OLD USERS (Admin, Students, TAs only - keep Teachers)
    // =====================================
    await pool.request().query(`
      DELETE FROM Users WHERE role IN ('Admin', 'Student', 'TA')
    `);

    console.log("✅ Old Admin, Student, and TA users deleted");

    // =====================================
    // 2. HASH PASSWORD
    // =====================================
    const plainPassword = "12345678";
    const passwordHash = await bcrypt.hash(plainPassword, 10);

    console.log("🔐 Password hashed:", plainPassword);

    // =====================================
    // 3. INSERT ADMIN
    // =====================================
    await pool.request()
      .input("name", sql.VarChar, "Subhan")
      .input("email", sql.VarChar, "admin@resora.com")
      .input("password_hash", sql.VarChar, passwordHash)
      .input("role", sql.VarChar, "Admin")
      .input("reference_id", sql.Int, 1)
      .query(`
        INSERT INTO Users (name, email, password_hash, role, reference_id)
        VALUES (@name, @email, @password_hash, @role, @reference_id)
      `);

    console.log("✅ Admin inserted: Subhan (admin@resora.com)");

    // =====================================
    // 4. INSERT STUDENTS (20 Students)
    // =====================================
    const students = [
      '24l0601@lhr.nu.edu.pk',
      '24l0602@lhr.nu.edu.pk',
      '24l0603@lhr.nu.edu.pk',
      '24l0604@lhr.nu.edu.pk',
      '24l0605@lhr.nu.edu.pk',
      '23l1101@lhr.nu.edu.pk',
      '23l1102@lhr.nu.edu.pk',
      '23l1103@lhr.nu.edu.pk',
      '23l1104@lhr.nu.edu.pk',
      '23l1105@lhr.nu.edu.pk',
      '22l2101@lhr.nu.edu.pk',
      '22l2102@lhr.nu.edu.pk',
      '22l2103@lhr.nu.edu.pk',
      '22l2104@lhr.nu.edu.pk',
      '22l2105@lhr.nu.edu.pk',
      '25l3001@lhr.nu.edu.pk',
      '25l3002@lhr.nu.edu.pk',
      '25l3003@lhr.nu.edu.pk',
      '25l3004@lhr.nu.edu.pk',
      '25l3005@lhr.nu.edu.pk'
    ];

    let studentCount = 0;

    for (const email of students) {
      // Get student details from Students table
      const result = await pool.request()
        .input("email", sql.VarChar, email)
        .query(`
          SELECT student_id, name
          FROM Students
          WHERE email = @email
        `);

      if (!result.recordset.length) {
        console.log(`⚠️  Skipped: ${email} not found in Students table`);
        continue;
      }

      const { student_id, name } = result.recordset[0];

      await pool.request()
        .input("name", sql.VarChar, name)
        .input("email", sql.VarChar, email)
        .input("password_hash", sql.VarChar, passwordHash)
        .input("role", sql.VarChar, "Student")
        .input("reference_id", sql.Int, student_id)
        .query(`
          INSERT INTO Users (name, email, password_hash, role, reference_id)
          VALUES (@name, @email, @password_hash, @role, @reference_id)
        `);

      studentCount++;
      console.log(`✅ Student inserted: ${name} (${email})`);
    }

    // =====================================
    // 5. INSERT TAs (5 TAs)
    // =====================================
    const tas = [
      'ta.huzaifa@nu.edu.pk',
      'ta.iqra@nu.edu.pk',
      'ta.rida@nu.edu.pk',
      'ta.mustafa@nu.edu.pk',
      'ta.sana@nu.edu.pk'
    ];

    let taCount = 0;

    for (const email of tas) {
      // Get TA details from TAs table
      const result = await pool.request()
        .input("email", sql.VarChar, email)
        .query(`
          SELECT ta_id, name
          FROM TAs
          WHERE email = @email
        `);

      if (!result.recordset.length) {
        console.log(`⚠️  Skipped: ${email} not found in TAs table`);
        continue;
      }

      const { ta_id, name } = result.recordset[0];

      await pool.request()
        .input("name", sql.VarChar, name)
        .input("email", sql.VarChar, email)
        .input("password_hash", sql.VarChar, passwordHash)
        .input("role", sql.VarChar, "TA")
        .input("reference_id", sql.Int, ta_id)
        .query(`
          INSERT INTO Users (name, email, password_hash, role, reference_id)
          VALUES (@name, @email, @password_hash, @role, @reference_id)
        `);

      taCount++;
      console.log(`✅ TA inserted: ${name} (${email})`);
    }

    console.log("\n" + "=".repeat(50));
    console.log("🎉 ALL USERS INSERTED SUCCESSFULLY!");
    console.log("=".repeat(50));
    console.log(`👤 Admin:    1 user inserted`);
    console.log(`📚 Students: ${studentCount} users inserted`);
    console.log(`🎓 TAs:      ${taCount} users inserted`);
    console.log("=".repeat(50));
    console.log("🔑 Default password for all: 12345678");
    console.log("=".repeat(50));

    await sql.close();

  } catch (err) {
    console.error("❌ Insert failed:", err.message);
    console.error(err);
  }
}

insertUsersData();