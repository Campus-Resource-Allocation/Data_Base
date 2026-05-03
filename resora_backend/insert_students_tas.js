/**
 * Insert Students and TAs Script
 * Inserts 20 students and 5 TAs
 * Run AFTER uploading timetable (so departments exist)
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

async function insertData() {
  try {
    console.log("═══════════════════════════════════════");
    console.log("🚀 INSERTING STUDENTS & TAs");
    console.log("═══════════════════════════════════════\n");

    const pool = await sql.connect(dbConfig);
    
    console.log("🔐 Hashing passwords...");
    const passwordHash = await bcrypt.hash("12345678", 10);

    console.log("🗑️  Cleaning old student/TA data...\n");

    // Delete old data
    await pool.request().query(`
      DELETE FROM Users WHERE role IN ('Student', 'TA');
      DELETE FROM TAs;
      DELETE FROM Students;
    `);

    console.log("✅ Old data deleted\n");

    // ============================================================
    // INSERT STUDENTS (20 students)
    // ============================================================
    console.log("🎓 Inserting Students...");

    const students = [
      { roll: '24L-0601', name: 'Ali Raza', email: '24l0601@lhr.nu.edu.pk', dept: 'BCS', batch: 2024, semester: 4 },
      { roll: '24L-0602', name: 'Ahmed Hassan', email: '24l0602@lhr.nu.edu.pk', dept: 'BCS', batch: 2024, semester: 4 },
      { roll: '24L-0603', name: 'Fatima Khan', email: '24l0603@lhr.nu.edu.pk', dept: 'BCS', batch: 2024, semester: 4 },
      { roll: '24L-0604', name: 'Ayesha Noor', email: '24l0604@lhr.nu.edu.pk', dept: 'BCS', batch: 2024, semester: 4 },
      { roll: '24L-0605', name: 'Hamza Tariq', email: '24l0605@lhr.nu.edu.pk', dept: 'BCS', batch: 2024, semester: 4 },
      
      { roll: '23L-1101', name: 'Huzaifa Khan', email: '23l1101@lhr.nu.edu.pk', dept: 'BSE', batch: 2023, semester: 6 },
      { roll: '23L-1102', name: 'Iqra Javed', email: '23l1102@lhr.nu.edu.pk', dept: 'BSE', batch: 2023, semester: 6 },
      { roll: '23L-1103', name: 'Abdullah Noor', email: '23l1103@lhr.nu.edu.pk', dept: 'BSE', batch: 2023, semester: 6 },
      { roll: '23L-1104', name: 'Noor Fatima', email: '23l1104@lhr.nu.edu.pk', dept: 'BSE', batch: 2023, semester: 6 },
      { roll: '23L-1105', name: 'Ayesha Siddiqui', email: '23l1105@lhr.nu.edu.pk', dept: 'BSE', batch: 2023, semester: 6 },
      
      { roll: '22L-2101', name: 'Rida Fatima', email: '22l2101@lhr.nu.edu.pk', dept: 'BDS', batch: 2022, semester: 8 },
      { roll: '22L-2102', name: 'Talha Raza', email: '22l2102@lhr.nu.edu.pk', dept: 'BDS', batch: 2022, semester: 8 },
      { roll: '22L-2103', name: 'Hira Malik', email: '22l2103@lhr.nu.edu.pk', dept: 'BDS', batch: 2022, semester: 8 },
      { roll: '22L-2104', name: 'Zain Ali', email: '22l2104@lhr.nu.edu.pk', dept: 'BDS', batch: 2022, semester: 8 },
      { roll: '22L-2105', name: 'Saif Ahmed', email: '22l2105@lhr.nu.edu.pk', dept: 'BDS', batch: 2022, semester: 2 },
      
      { roll: '21L-3001', name: 'Mustafa Ali', email: '25l3001@lhr.nu.edu.pk', dept: 'BCS', batch: 2025, semester: 2 },
      { roll: '21L-3002', name: 'Sana Javed', email: '25l3002@lhr.nu.edu.pk', dept: 'BCS', batch: 2025, semester: 2 },
      { roll: '21L-3003', name: 'Bilal Ahmed', email: '25l3003@lhr.nu.edu.pk', dept: 'BCS', batch: 2025, semester: 2 },
      { roll: '21L-3004', name: 'Dua Khan', email: '25l3004@lhr.nu.edu.pk', dept: 'BCS', batch: 2025, semester: 2 },
      { roll: '21L-3005', name: 'Areeba Shah', email: '25l3005@lhr.nu.edu.pk', dept: 'BCS', batch: 2025, semester: 2 },
    ];

    let studentCount = 0;

    for (const s of students) {
      try {
        const deptResult = await pool.request().query(`
          SELECT department_id FROM Departments WHERE name = '${s.dept}'
        `);

        if (!deptResult.recordset || deptResult.recordset.length === 0) {
          console.log(`   ⚠️  Skipping ${s.name} - Department '${s.dept}' not found`);
          continue;
        }

        const deptId = deptResult.recordset[0].department_id;

        await pool.request().query(`
          INSERT INTO Students (roll_number, name, batch_year, semester, department_id, enrollment_status, email)
          VALUES ('${s.roll}', '${s.name}', ${s.batch}, ${s.semester}, ${deptId}, 'Active', '${s.email}')
        `);

        const studentResult = await pool.request().query(`
          SELECT student_id, section FROM Students WHERE roll_number = '${s.roll}'
        `);

        const student = studentResult.recordset[0];

        await pool.request().query(`
          INSERT INTO Users (name, email, password_hash, role, reference_id)
          VALUES ('${s.name}', '${s.email}', '${passwordHash}', 'Student', ${student.student_id})
        `);

        console.log(`   ✅ ${s.name} (${s.roll}) - Section: ${student.section}`);
        studentCount++;

      } catch (err) {
        console.log(`   ❌ Error: ${s.name} - ${err.message}`);
      }
    }

    console.log(`\n✅ ${studentCount}/20 Students inserted\n`);

    // ============================================================
    // INSERT TAs (5 TAs)
    // ============================================================
    console.log("👨‍🏫 Inserting TAs...");

    const tas = [
      { roll: '23L-1101', name: 'Huzaifa Khan', email: 'ta.huzaifa@nu.edu.pk', dept: 'BSE', teacher: 'Hina I' },
      { roll: '23L-1102', name: 'Iqra Javed', email: 'ta.iqra@nu.edu.pk', dept: 'BSE', teacher: 'A Qadeer' },
      { roll: '22L-2101', name: 'Rida Fatima', email: 'ta.rida@nu.edu.pk', dept: 'BDS', teacher: 'Ali M' },
      { roll: '21L-3001', name: 'Mustafa Ali', email: 'ta.mustafa@nu.edu.pk', dept: 'BCS', teacher: 'Aamir W' },
      { roll: '21L-3002', name: 'Sana Javed', email: 'ta.sana@nu.edu.pk', dept: 'BCS', teacher: 'Farooq Ali' },
    ];

    let taCount = 0;

    for (const ta of tas) {
      try {
        const deptResult = await pool.request().query(`
          SELECT department_id FROM Departments WHERE name = '${ta.dept}'
        `);

        if (!deptResult.recordset || deptResult.recordset.length === 0) {
          console.log(`   ⚠️  Skipping ${ta.name} - Department '${ta.dept}' not found`);
          continue;
        }

        const deptId = deptResult.recordset[0].department_id;

        const teacherResult = await pool.request().query(`
          SELECT teacher_id FROM Teachers WHERE name = '${ta.teacher}'
        `);

        if (!teacherResult.recordset || teacherResult.recordset.length === 0) {
          console.log(`   ⚠️  Skipping ${ta.name} - Teacher '${ta.teacher}' not found`);
          continue;
        }

        const teacherId = teacherResult.recordset[0].teacher_id;

        await pool.request().query(`
          INSERT INTO TAs (roll_number, name, email, department_id, teacher_id)
          VALUES ('${ta.roll}', '${ta.name}', '${ta.email}', ${deptId}, ${teacherId})
        `);

        const taResult = await pool.request().query(`
          SELECT ta_id FROM TAs WHERE email = '${ta.email}'
        `);

        const taId = taResult.recordset[0].ta_id;

        await pool.request().query(`
          INSERT INTO Users (name, email, password_hash, role, reference_id)
          VALUES ('${ta.name}', '${ta.email}', '${passwordHash}', 'TA', ${taId})
        `);

        console.log(`   ✅ ${ta.name} (${ta.roll}) - Supervisor: ${ta.teacher}`);
        taCount++;

      } catch (err) {
        console.log(`   ❌ Error: ${ta.name} - ${err.message}`);
      }
    }

    console.log(`\n✅ ${taCount}/5 TAs inserted\n`);

    // ============================================================
    // SUMMARY
    // ============================================================
    console.log("═══════════════════════════════════════");
    console.log("📊 INSERTION SUMMARY");
    console.log("═══════════════════════════════════════");
    console.log(`🎓 Students: ${studentCount}/20`);
    console.log(`👨‍🏫 TAs:      ${taCount}/5`);
    console.log(`───────────────────────────────────────`);
    console.log(`👥 Total:    ${studentCount + taCount} users`);
    console.log("═══════════════════════════════════════\n");
    console.log("🔐 Default password: 12345678\n");
    console.log("✅ Data insertion completed!\n");

    pool.close();
    process.exit(0);

  } catch (err) {
    console.error("\n❌ ERROR:", err.message);
    console.error(err);
    process.exit(1);
  }
}

insertData();