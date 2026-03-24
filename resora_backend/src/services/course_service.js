const { sequelize } = require("../../config/db_config");

class CourseService {

    // 1. Get all courses (SELECT)
    async get_all() {
        const [result] = await sequelize.query(`SELECT * FROM Courses`, { replacements: [] });
        return result;
    }

    // 2. Get course by code (SELECT + WHERE)
    async get_by_id(course_code) {
        const [result] = await sequelize.query(`SELECT * FROM Courses WHERE course_code = ?`, { replacements: [course_code] });
        return result[0];
    }

    // 3. Create course (INSERT)
    async create(course_code, name, credit_hours, department_id, course_type, semester) {
        const [result] = await sequelize.query(`INSERT INTO Courses (course_code, name, credit_hours, department_id, course_type, semester) 
                                            VALUES (?, ?, ?, ?, ?, ?)`, { replacements: [course_code, name, credit_hours, department_id, course_type, semester] });
        return result;
    }

    // 4. Update course (UPDATE)
    async update(course_code, name, credit_hours, department_id, course_type, semester) {
        const [result] = await sequelize.query(`UPDATE Courses 
                                            SET name = ?, credit_hours = ?, department_id = ?, course_type = ?, semester = ? 
                                            WHERE course_code = ?`, { replacements: [name, credit_hours, department_id, course_type, semester, course_code] });
        return result;
    }

    // 5. Delete course (DELETE)
    async delete(course_code) {
        const [result] = await sequelize.query(`DELETE FROM Courses WHERE course_code = ?`, { replacements: [course_code] });
        return result;
    }

    // 6. Search course by name (LIKE)
    async search_by_name(name) {
        const [result] = await sequelize.query(`SELECT * FROM Courses WHERE name LIKE ?`, { replacements: [`%${name}%`] });
        return result;
    }

    // 7. Get courses by semester ordered by credit hours (WHERE + ORDER BY)
    async get_by_semester(semester) {
        const [result] = await sequelize.query(`SELECT * FROM Courses 
                                            WHERE semester = ? 
                                            ORDER BY credit_hours DESC`, { replacements: [semester] });
        return result;
    }

    // 8. Count courses per department (COUNT + GROUP BY)
    async count_by_department() {
        const [result] = await sequelize.query(`SELECT department_id, COUNT(*) AS total_courses 
                                            FROM Courses 
                                            GROUP BY department_id`, { replacements: [] });
        return result;
    }

    // 9. Get departments with more than 5 courses (HAVING + GROUP BY)
    async get_departments_with_many_courses() {
        const [result] = await sequelize.query(`SELECT department_id, COUNT(*) AS total_courses 
                                            FROM Courses 
                                            GROUP BY department_id 
                                            HAVING COUNT(*) > 5`, { replacements: [] });
        return result;
    }

    // 10. Get courses with department info (JOIN)
    async get_courses_with_department() {
        const [result] = await sequelize.query(`SELECT c.course_code, c.name AS course_name, c.credit_hours, c.course_type, c.semester,
                                                   d.department_id, d.name AS department_name
                                            FROM Courses c 
                                            JOIN Departments d ON c.department_id = d.department_id`, { replacements: [] });
        return result;
    }

    // 11. Get courses with their schedules (LEFT JOIN)
    async get_courses_with_schedules() {
        const [result] = await sequelize.query(`SELECT c.course_code, c.name AS course_name, c.semester,
                                                   s.schedule_id, s.section, s.batch_year
                                            FROM Courses c 
                                            LEFT JOIN Schedules s ON c.course_code = s.course_code`, { replacements: [] });
        return result;
    }

    // 12. Get courses with avg credit hours per department (AVG + GROUP BY)
    async get_avg_credit_hours_by_department() {
        const [result] = await sequelize.query(`SELECT department_id, AVG(credit_hours) AS avg_credit_hours
                                            FROM Courses
                                            GROUP BY department_id`, { replacements: [] });
        return result;
    }

    // 13. Get courses that are scheduled (SUB QUERY)
    async get_scheduled_courses() {
        const [result] = await sequelize.query(`SELECT * FROM Courses 
                                            WHERE course_code IN (
                                              SELECT course_code FROM Schedules
                                            )`, { replacements: [] });
        return result;
    }

    // 14. Get courses by type and department (WHERE + ORDER BY)
    async get_by_type_and_department(course_type, department_id) {
        const [result] = await sequelize.query(`SELECT * FROM Courses 
                                            WHERE course_type = ? AND department_id = ?
                                            ORDER BY semester ASC`, { replacements: [course_type, department_id] });
        return result;
    }

    // 15. Get total credit hours per semester (SUM + GROUP BY)
    async get_total_credit_hours_by_semester() {
        const [result] = await sequelize.query(`SELECT semester, SUM(credit_hours) AS total_credit_hours
                                            FROM Courses
                                            GROUP BY semester
                                            ORDER BY semester ASC`, { replacements: [] });
        return result;
    }

}

module.exports = new CourseService();