const { sequelize } = require("../../config/db_config");

class DepartmentService {

    // 1. Get all departments
    async get_all() {
        const [result] = await sequelize.query(
            `SELECT * FROM Departments`
        );
        return result;
    }

    // 2. Get department by id
    async get_by_id(department_id) {
        const [result] = await sequelize.query(
            `SELECT * FROM Departments WHERE department_id = ?`,
            { replacements: [department_id] }
        );
        return result[0];
    }

    // 3. Create department
    async create(name) {
        const [result] = await sequelize.query(
            `INSERT INTO Departments (name) VALUES (?)`,
            { replacements: [name] }
        );
        return result;
    }

    // 4. Update department
    async update(department_id, name) {
        const [result] = await sequelize.query(
            `UPDATE Departments SET name = ? WHERE department_id = ?`,
            { replacements: [name, department_id] }
        );
        return result;
    }

    // 5. Delete department
    async delete(department_id) {
        const [result] = await sequelize.query(
            `DELETE FROM Departments WHERE department_id = ?`,
            { replacements: [department_id] }
        );
        return result;
    }

    // 6. Get department with all its teachers
    async get_department_with_teachers(department_id) {
        const [result] = await sequelize.query(
            `SELECT d.department_id, d.name AS department_name,
              t.teacher_id, t.name AS teacher_name, t.email
       FROM Departments d
       LEFT JOIN Teachers t ON d.department_id = t.department_id
       WHERE d.department_id = ?`,
            { replacements: [department_id] }
        );
        return result;
    }

    // 7. Get department with all its courses
    async get_department_with_courses(department_id) {
        const [result] = await sequelize.query(
            `SELECT d.department_id, d.name AS department_name,
              c.course_code, c.name AS course_name, c.credit_hours, c.semester
       FROM Departments d
       LEFT JOIN Courses c ON d.department_id = c.department_id
       WHERE d.department_id = ?`,
            { replacements: [department_id] }
        );
        return result;
    }
}

module.exports = new DepartmentService();