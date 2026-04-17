const User = require("../models/User");
const Student = require("../models/Student");

exports.createStudent = async ({ name, email, password, roll_number, batch_year, section, department_id }) => {
  try {
    const user = await User.create({
      email,
      password_hash: password,
      role: "Student",
      reference_id: 0
    });

    const student = await Student.create({
      name,
      email,
      roll_number,
      batch_year,
      section,
      department_id,
      user_id: user.user_id,
      enrollment_status: 'Active'
    });

    return { success: true, data: student };
  } catch (err) {
    throw new Error(err.message);
  }
};

exports.deleteStudent = async (student_id) => {
  try {
    const student = await Student.findByPk(student_id);
    if (!student) throw new Error("Student not found");

    const userId = student.user_id;

    await Student.destroy({ where: { student_id } });
    await User.destroy({ where: { user_id: userId } });

    return { success: true, message: "Student and user deleted" };
  } catch (err) {
    throw new Error(err.message);
  }
};