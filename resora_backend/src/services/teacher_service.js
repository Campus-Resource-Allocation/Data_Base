const bcrypt = require("bcrypt");
const User = require("../models/User");
const Teacher = require("../models/Teacher");
const sequelize = require("../../config/db_config");

exports.createTeacher = async ({ name, email, password, department_id, department_name, course, courses, subject }) => {
  try {
    if (!name || !email || !password) {
      throw new Error("Missing required fields: name, email, password");
    }

    // Resolve department_id if department_name is provided
    let resolvedDeptId = department_id;
    if (!resolvedDeptId && department_name) {
      const [dept] = await sequelize.query(`
        SELECT department_id FROM Departments WHERE name = :name
      `, {
        replacements: { name: department_name }
      });
      if (dept.length) {
        resolvedDeptId = dept[0].department_id;
      }
    }

    // First create teacher record
    const teacher = await Teacher.create({
      name,
      email,
      department_id: resolvedDeptId || null
    });

    const password_hash = await bcrypt.hash(password, 10);

    // Then create user with reference_id pointing to teacher
    const user = await User.create({
      name,
      email,
      password_hash,
      role: "Teacher",
      reference_id: teacher.teacher_id
    });

    const courseItems = [];
    if (course) courseItems.push(course);
    if (subject) courseItems.push(subject);
    if (Array.isArray(courses)) courseItems.push(...courses);

    const assignedCourses = [];
    for (const item of courseItems) {
      const courseData = typeof item === "string" ? { course_code: item } : item || {};
      const course_code = courseData.course_code?.trim();
      if (!course_code) continue;

      const [existing] = await sequelize.query(`
        SELECT course_code FROM Courses WHERE course_code = :course_code
      `, {
        replacements: { course_code }
      });

      if (existing.length) {
        await sequelize.query(`
          UPDATE Courses
          SET teacher_id = :teacher_id
          WHERE course_code = :course_code
        `, {
          replacements: {
            teacher_id: teacher.teacher_id,
            course_code
          }
        });
        assignedCourses.push({ course_code, action: "assigned" });
        continue;
      }

      if (courseData.name && courseData.credit_hours != null && courseData.department_id != null && courseData.course_type && courseData.semester != null) {
        await sequelize.query(`
          INSERT INTO Courses (course_code, name, credit_hours, department_id, course_type, semester, teacher_id)
          VALUES (:course_code, :name, :credit_hours, :department_id, :course_type, :semester, :teacher_id)
        `, {
          replacements: {
            course_code,
            name: courseData.name,
            credit_hours: courseData.credit_hours,
            department_id: courseData.department_id,
            course_type: courseData.course_type,
            semester: courseData.semester,
            teacher_id: teacher.teacher_id
          }
        });
        assignedCourses.push({ course_code, action: "created_and_assigned" });
      }
    }

    return { success: true, data: teacher, assignedCourses };
  } catch (err) {
    console.error("❌ Create teacher error details:", {
      message: err.message,
      errors: err.errors,
      stack: err.stack
    });
    throw new Error(`Failed to create teacher: ${err.message}`);
  }
};

// ✅ ADD THIS FUNCTION
exports.get_all_teachers = async () => {
  try {
    const [data] = await sequelize.query(`
      SELECT 
        t.teacher_id,
        t.name,
        t.email,
        t.department_id,
        d.name AS department_name,
        (SELECT COUNT(*) FROM Courses WHERE teacher_id = t.teacher_id) AS total_courses,
        CASE 
          WHEN EXISTS (SELECT 1 FROM Users WHERE reference_id = t.teacher_id AND role = 'Teacher') 
          THEN 'Active' 
          ELSE 'Inactive' 
        END AS status
      FROM Teachers t
      LEFT JOIN Departments d ON t.department_id = d.department_id
      ORDER BY t.name
    `);
    
    return data;
  } catch (err) {
    throw new Error(err.message);
  }
};

exports.deleteTeacher = async (teacher_id) => {
  try {
    const teacher = await Teacher.findByPk(teacher_id);
    if (!teacher) throw new Error("Teacher not found");

    await Teacher.destroy({ where: { teacher_id } });
    await User.destroy({ where: { role: 'Teacher', reference_id: teacher.teacher_id } });

    return { success: true, message: "Teacher and user deleted" };
  } catch (err) {
    throw new Error(err.message);
  }
};

// Complex Nested Query: Find teachers who are teaching more than the average number of courses
exports.get_high_workload_teachers = async () => {
    const [data] = await sequelize.query(`
        SELECT name, email 
        FROM Teachers 
        WHERE teacher_id IN (
            SELECT teacher_id 
            FROM Courses 
            GROUP BY teacher_id 
            HAVING COUNT(course_code) > (
                SELECT AVG(course_count) 
                FROM (
                    SELECT COUNT(course_code) AS course_count 
                    FROM Courses 
                    GROUP BY teacher_id
                ) AS AvgCounts
            )
        )
    `);
    return data;
};

// Group by department (Teachers)
exports.get_teacher_count_by_dept = async () => {
    const [data] = await sequelize.query(`
        SELECT 
            d.name AS department_name, 
            COUNT(t.teacher_id) AS total_teachers
        FROM Departments d
        LEFT JOIN Teachers t ON d.department_id = t.department_id
        GROUP BY d.name
    `);
    return data;
};