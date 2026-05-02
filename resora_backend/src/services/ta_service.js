// =============================================
// FILE: src/services/ta_service.js
// =============================================
const bcrypt = require("bcrypt");
const sequelize = require("../../config/db_config");
const User = require("../models/User");
const TA = require("../models/TA");

// ✅ GET ALL TAs
exports.get_all_tas = async () => {
  try {
    const [data] = await sequelize.query(`
      SELECT 
        t.ta_id,
        t.name,
        t.email,
        t.roll_number,
        t.department_id,
        d.name AS department_name,
        t.teacher_id,
        tr.name AS teacher_name
      FROM TAs t
      LEFT JOIN Departments d ON t.department_id = d.department_id
      LEFT JOIN Teachers tr ON t.teacher_id = tr.teacher_id
      ORDER BY t.name
    `);
    
    return data;
  } catch (err) {
    throw new Error(err.message);
  }
};

// ✅ CREATE TA - FIXED: Get teacher_id from teacher_email
exports.createTA = async ({ name, email, password, roll_number, department_id, teacher_email }) => {
  try {
    console.log("📝 Creating TA:", { name, roll_number, teacher_email, department_id });

    // ✅ Get teacher_id from teacher_email
    const [teachers] = await sequelize.query(`
      SELECT teacher_id FROM Teachers WHERE email = :teacher_email
    `, {
      replacements: { teacher_email }
    });

    if (!teachers || teachers.length === 0) {
      throw new Error(`Teacher not found with email: ${teacher_email}`);
    }

    const teacher_id = teachers[0].teacher_id;
    console.log("✅ Found teacher_id:", teacher_id);

    // Hash password
    const password_hash = await bcrypt.hash(password, 10);

    // Insert TA
    await sequelize.query(`
      INSERT INTO TAs (roll_number, name, email, department_id, teacher_id)
      VALUES (:roll_number, :name, :email, :department_id, :teacher_id)
    `, {
      replacements: {
        roll_number,
        name,
        email,
        department_id,
        teacher_id
      }
    });

    console.log("✅ TA inserted, fetching back...");

    // Fetch the created TA
    const [tas] = await sequelize.query(`
      SELECT * FROM TAs WHERE email = :email
    `, {
      replacements: { email }
    });

    const ta = tas[0];
    console.log("✅ TA fetched:", ta);

    // Create user account
    await sequelize.query(`
      INSERT INTO Users (name, email, password_hash, role, reference_id)
      VALUES (:name, :email, :password_hash, :role, :reference_id)
    `, {
      replacements: {
        name,
        email,
        password_hash,
        role: 'TA',
        reference_id: ta.ta_id
      }
    });

    console.log("✅ User created for TA");

    return { success: true, data: ta };
  } catch (err) {
    console.error("❌ Create TA error:", err);
    throw new Error(err.message);
  }
};

// ✅ DELETE TA
exports.deleteTA = async (ta_id) => {
  try {
    console.log("🗑️ Deleting TA:", ta_id);

    // First delete user
    await sequelize.query(`
      DELETE FROM Users WHERE role = 'TA' AND reference_id = :ta_id
    `, {
      replacements: { ta_id }
    });

    // Then delete TA
    await sequelize.query(`
      DELETE FROM TAs WHERE ta_id = :ta_id
    `, {
      replacements: { ta_id }
    });

    console.log("✅ TA deleted");

    return { success: true, message: "TA and user deleted" };
  } catch (err) {
    console.error("❌ Delete TA error:", err);
    throw new Error(err.message);
  }
};