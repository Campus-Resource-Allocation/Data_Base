const { sequelize } = require("../../config/db_config");

class TeacherService {

    // 1. Get all teachers
    async get_all() {
        const [result] = await sequelize.query(`SELECT * FROM Teachers`, { replacements: [] });
        return result;
    }

    // 2. Get teacher by id
    async get_by_id(teacher_id) {
        const [result] = await sequelize.query(`SELECT * FROM Teachers 
                                            WHERE teacher_id = ?`, { replacements: [teacher_id] });
        return result[0];
    }

    // 3. Create teacher
    async create(name, department_id, email) {
        const [result] = await sequelize.query(`INSERT INTO Teachers (name, department_id, email) 
                                            VALUES (?, ?, ?)`, { replacements: [name, department_id, email] });
        return result;
    }

    // 4. Update teacher
    async update(teacher_id, name, department_id, email) {
        const [result] = await sequelize.query(`UPDATE Teachers 
                                            SET name = ?, department_id = ?, email = ? 
                                            WHERE teacher_id = ?`, { replacements: [name, department_id, email, teacher_id] });
        return result;
    }

    // 5. Delete teacher
    async delete(teacher_id) {
        const [result] = await sequelize.query(`DELETE FROM Teachers 
                                                WHERE teacher_id = ?`, { replacements: [teacher_id] });
        return result;
    }

    // 6. Get teacher with department
    async get_teacher_with_department(teacher_id) {
        const [result] = await sequelize.query(`SELECT  t.teacher_id, t.name AS teacher_name, t.email, t.is_available,
                                            FROM Teachers t LEFT JOIN Departments d ON t.department_id=d.department_id
                                            WHERE t.teacher_id=?`, { replacements: [teacher_id] });
        return result;
    }

    // 7. Get available teachers
    async get_available_teachers() {
        const [result] = await sequelize.query(`SELECT * FROM Teachers WHERE is_available = 1`, { replacements: [] });
        return result;
    }

    // 8. Update availability
    async update_availability(teacher_id, is_available) {
        const [result] = await sequelize.query(`UPDATE Teachers SET is_available = ? WHERE teacher_id = ?`, { replacements: [is_available, teacher_id] });
        return result;
    }

}

module.exports = new TeacherService();