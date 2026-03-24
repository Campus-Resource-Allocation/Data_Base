const { sequelize } = require("../../config/db_config");

class StudentService {

    // 1. Get all students
    async get_all() {
        const [result] = await sequelize.query(`SELECT * 
                                            FROM Students`, { replacements: [] });
        return result;
    }

    // 2. Get student by roll number
    async get_by_id(roll_number) {
        const [result] = await sequelize.query(`SELECT * 
                                            FROM Students 
                                            WHERE roll_number = ?`, { replacements: [roll_number] });
        return result[0];
    }

    // 3. Create student
    async create(roll_number, name, batch_year, section, department_id, email) {
        const [result] = await sequelize.query(`INSERT INTO Students (roll_number, name, batch_year, section, department_id, email) 
                                            VALUES (?, ?, ?, ?, ?, ?)`, { replacements: [roll_number, name, batch_year, section, department_id, email] });
        return result;
    }

    // 4. Update student
    async update(roll_number, name, batch_year, section, department_id, email) {
        const [result] = await sequelize.query(`UPDATE Students 
                                            SET name = ?, batch_year = ?, section = ?, department_id = ?, email = ? 
                                            WHERE roll_number = ?`, { replacements: [name, batch_year, section, department_id, email, roll_number] });
        return result;
    }

    // 5. Delete student
    async delete(roll_number) {
        const [result] = await sequelize.query(`DELETE 
                                            FROM Students 
                                            WHERE roll_number = ?`, { replacements: [roll_number] });
        return result;
    }

    // 6. Get students by department
    async get_by_department(department_id) {
        const [result] = await sequelize.query(`SELECT * 
                                            FROM Students 
                                            WHERE department_id = ?`, { replacements: [department_id] });
        return result;
    }

    // 7. Get students by batch and section
    async get_by_batch_and_section(batch_year, section) {
        const [result] = await sequelize.query(`SELECT * FROM Students 
                                            WHERE batch_year = ? 
                                            AND section = ?`, { replacements: [batch_year, section] });
        return result;
    }

    // 8. Update enrollment status
    async update_enrollment_status(roll_number, enrollment_status) {
        const [result] = await sequelize.query(`UPDATE Students 
                                            SET enrollment_status = ? 
                                            WHERE roll_number = ?`, { replacements: [enrollment_status, roll_number] });
        return result;
    }

    // 9. Get student with department info
    async get_student_with_department(roll_number) {
        const [result] = await sequelize.query(`SELECT s.roll_number, s.name AS student_name, s.batch_year, s.section, s.email, s.enrollment_status,
                                                   d.department_id, d.name AS department_name
                                            FROM Students s LEFT JOIN Departments d ON s.department_id = d.department_id
                                            WHERE s.roll_number = ?`, { replacements: [roll_number] });
        return result[0];
    }

}

module.exports = new StudentService();