// =============================================
// FILE: src/services/student_service.js
// =============================================
const bcrypt = require("bcrypt");
const sequelize = require("../../config/db_config");
const User = require("../models/User");
const Student = require("../models/student");

// ✅ GET ALL STUDENTS
exports.get_all_students = async () => {
  try {
    const [data] = await sequelize.query(`
      SELECT 
        s.student_id,
        s.name,
        s.roll_number,
        s.email,
        s.department_id,
        d.name AS department_name,
        s.batch_year,
        s.section,
        s.semester,
        s.enrollment_status
      FROM Students s
      LEFT JOIN Departments d ON s.department_id = d.department_id
      ORDER BY s.name
    `);
    
    return data;
  } catch (err) {
    throw new Error(err.message);
  }
};

// ✅ CREATE STUDENT - FIXED: semester instead of section
exports.createStudent = async ({ name, email, password, roll_number, department_id, batch_year, semester }) => {
  try {
    console.log("📝 Creating student:", { name, roll_number, semester, department_id, batch_year });

    // Hash password
    const password_hash = await bcrypt.hash(password, 10);

    // Use raw SQL INSERT (avoid trigger conflict)
    await sequelize.query(`
      INSERT INTO Students (roll_number, name, batch_year, semester, department_id, enrollment_status, email)
      VALUES (:roll_number, :name, :batch_year, :semester, :department_id, :enrollment_status, :email)
    `, {
      replacements: {
        roll_number,
        name,
        batch_year,
        semester,  // ✅ semester, not section
        department_id,
        enrollment_status: 'Active',
        email
      }
    });

    console.log("✅ Student inserted, fetching back...");

    // Fetch the created student (with auto-generated section)
    const [students] = await sequelize.query(`
      SELECT * FROM Students WHERE roll_number = :roll_number
    `, {
      replacements: { roll_number }
    });

    const student = students[0];
    console.log("✅ Student fetched:", student);

    // Create user account
    await sequelize.query(`
      INSERT INTO Users (name, email, password_hash, role, reference_id)
      VALUES (:name, :email, :password_hash, :role, :reference_id)
    `, {
      replacements: {
        name,
        email,
        password_hash,
        role: 'Student',
        reference_id: student.student_id
      }
    });

    console.log("✅ User created for student");

    return { success: true, data: student };
  } catch (err) {
    console.error("❌ Create student error:", err);
    throw new Error(err.message);
  }
};

// ✅ DELETE STUDENT
exports.deleteStudent = async (student_id) => {
  try {
    console.log("🗑️ Deleting student:", student_id);

    // First delete user
    await sequelize.query(`
      DELETE FROM Users WHERE role = 'Student' AND reference_id = :student_id
    `, {
      replacements: { student_id }
    });

    // Then delete student
    await sequelize.query(`
      DELETE FROM Students WHERE student_id = :student_id
    `, {
      replacements: { student_id }
    });

    console.log("✅ Student deleted");

    return { success: true, message: "Student and user deleted" };
  } catch (err) {
    console.error("❌ Delete student error:", err);
    throw new Error(err.message);
  }
};

// =============================================
// GET STUDENT TIMETABLE
// =============================================

exports.get_student_timetable = async (student_id) => {
  try {
    const [data] = await sequelize.query(`
      SELECT
          s.schedule_id,
          s.course_code,
          c.name AS course_name,
          t.name AS teacher_name,
          r.room_number,
          ts.day,
          ts.start_time,
          ts.end_time,
          s.section,
          d.name AS department_name

      FROM Schedules s

      JOIN Courses c ON s.course_code = c.course_code
      LEFT JOIN Teachers t ON s.teacher_id = t.teacher_id
      JOIN Rooms r ON s.room_id = r.room_id
      JOIN TimeSlots ts ON s.slot_id = ts.slot_id
      JOIN Departments d ON s.department_id = d.department_id

      WHERE
          s.department_id = (
              SELECT department_id
              FROM Students
              WHERE student_id = :student_id
          )

      AND s.section LIKE '%' + (
              SELECT section
              FROM Students
              WHERE student_id = :student_id
          ) + '%'

      ORDER BY ts.day, ts.start_time
    `, {
      replacements: { student_id }
    });

    return data;

  } catch (err) {
    throw new Error(err.message);
  }
};

// =============================================
// FIND CURRENT CLASS / CLASS LOCATOR
// =============================================

exports.find_my_class = async (student_id) => {
  try {
    const [data] = await sequelize.query(`
      SELECT TOP 1
          s.schedule_id,
          s.course_code,
          c.name AS course_name,
          t.name AS teacher_name,
          r.room_number,
          r.building,
          ts.day,
          ts.start_time,
          ts.end_time,
          s.section

      FROM Schedules s

      JOIN Courses c ON s.course_code = c.course_code
      LEFT JOIN Teachers t ON s.teacher_id = t.teacher_id
      JOIN Rooms r ON s.room_id = r.room_id
      JOIN TimeSlots ts ON s.slot_id = ts.slot_id

      WHERE
          s.department_id = (
              SELECT department_id
              FROM Students
              WHERE student_id = :student_id
          )

      AND s.section LIKE '%' + (
              SELECT section
              FROM Students
              WHERE student_id = :student_id
          ) + '%'

      AND ts.day = DATENAME(WEEKDAY, GETDATE())

      AND CAST(GETDATE() AS TIME)
          BETWEEN ts.start_time AND ts.end_time

      ORDER BY ts.start_time
    `, {
      replacements: { student_id }
    });

    if (!data.length) {
      return { message: "No class right now" };
    }

    return data[0];

  } catch (err) {
    throw new Error(err.message);
  }
};

// =============================================
// STATS FUNCTIONS
// =============================================

exports.get_enrollment_stats = async () => {
  const [data] = await sequelize.query(`
    SELECT enrollment_status, COUNT(*) AS count
    FROM Students
    GROUP BY enrollment_status
  `);
  return data;
};

exports.get_batch_stats = async () => {
  const [data] = await sequelize.query(`
    SELECT batch_year, COUNT(*) AS student_count
    FROM Students
    GROUP BY batch_year
    ORDER BY batch_year DESC
  `);
  return data;
};

exports.get_section_stats = async () => {
  const [data] = await sequelize.query(`
    SELECT section, COUNT(*) AS total_students
    FROM Students
    GROUP BY section
    ORDER BY section
  `);
  return data;
};

exports.get_section_batch_stats = async () => {
  const [data] = await sequelize.query(`
    SELECT batch_year, section, COUNT(*) AS student_count
    FROM Students
    GROUP BY batch_year, section
    ORDER BY batch_year DESC, section ASC
  `);
  return data;
};