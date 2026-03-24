//handles UC 13,20,21,22
const { sequelize } = require("../../config/db_config");

class student_view_service {

  // uc13: view/filter timetable

  async view_timetable(filters = {}) {
    const { department_id, section, batch_year, teacher_id, room_id } = filters;

    let where_clause = `WHERE 1=1`;
    const replacements = [];

    if (department_id) {
      where_clause += ` AND c.department_id = ?`;
      replacements.push(department_id);
    }
    if (section) {
      where_clause += ` AND sc.section = ?`;
      replacements.push(section);
    }
    if (batch_year) {
      where_clause += ` AND sc.batch_year = ?`;
      replacements.push(batch_year);
    }
    if (teacher_id) {
      where_clause += ` AND sc.teacher_id = ?`;
      replacements.push(teacher_id);
    }
    if (room_id) {
      where_clause += ` AND sc.room_id = ?`;
      replacements.push(room_id);
    }

    const [result] = await sequelize.query(
      `SELECT 
          sc.schedule_id,
          sc.course_id,
          c.course_name,
          c.course_code,
          sc.section,
          sc.batch_year,
          r.room_number,
          r.building,
          r.floor,
          t.name        AS teacher_name,
          ts.day,
          ts.start_time,
          ts.end_time
       FROM Schedules sc
       JOIN Courses   c  ON sc.course_id   = c.course_id
       JOIN Rooms     r  ON sc.room_id     = r.room_id
       JOIN Teachers  t  ON sc.teacher_id  = t.teacher_id
       JOIN TimeSlots ts ON sc.timeslot_id = ts.timeslot_id
       ${where_clause}
       ORDER BY ts.day, ts.start_time`,
      { replacements }
    );

    return result;
  }

  // uc20: search class 

  async search_class(course_code, section, batch_year) {
    const [result] = await sequelize.query(
      `SELECT
          sc.schedule_id,
          c.course_code,
          c.course_name,
          sc.section,
          sc.batch_year,
          sc.teacher_id,
          r.room_id,
          r.room_number,
          r.building,
          r.floor,
          t.teacher_id,
          t.name        AS teacher_name,
          t.department,
          t.email       AS teacher_email,
          t.office_hours,
          ts.day,
          ts.start_time,
          ts.end_time
       FROM Schedules sc
       JOIN Courses   c  ON sc.course_id   = c.course_id
       JOIN Rooms     r  ON sc.room_id     = r.room_id
       JOIN Teachers  t  ON sc.teacher_id  = t.teacher_id
       JOIN TimeSlots ts ON sc.timeslot_id = ts.timeslot_id
       WHERE c.course_code = ?
         AND sc.section    = ?
         AND sc.batch_year = ?`,
      { replacements: [course_code, section, batch_year] }
    );

    return result[0] || null;
  }

  // uc21: view class location 

  get_class_location(schedule_record) {
    if (!schedule_record) return null;

    if (!schedule_record.room_number) {
      return {
        room_number: "TBA",
        building: "TBA",
        floor: "TBA",
        day: schedule_record.day || "TBA",
        start_time: schedule_record.start_time || "TBA",
        end_time: schedule_record.end_time || "TBA",
        status: "TBA",
        message: "Room: TBA — contact your department for location.",
      };
    }

    return {
      room_number: schedule_record.room_number,
      building: schedule_record.building,
      floor: schedule_record.floor,
      day: schedule_record.day,
      start_time: schedule_record.start_time,
      end_time: schedule_record.end_time,
      status: this.get_class_status(
        schedule_record.day,
        schedule_record.start_time,
        schedule_record.end_time
      ),
    };
  }

  // private helper

  get_class_status(day, start_time, end_time) {
    const days = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
    const now = new Date();
    const today = days[now.getDay()];

    if (today !== day) return "upcoming";

    const [sh, sm] = start_time.split(":").map(Number);
    const [eh, em] = end_time.split(":").map(Number);

    const start = new Date(); start.setHours(sh, sm, 0, 0);
    const end   = new Date(); end.setHours(eh, em, 0, 0);

    if (now >= start && now <= end) return "in_progress";
    if (now > end) return "completed";
    if ((start - now) / 60000 <= 30) return "starting_soon";

    return "upcoming";
  }

  // uc22: view instructor details

  async view_instructor_details(teacher_id) {
    const [result] = await sequelize.query(
      `SELECT
          name,
          department,
          email,
          office_hours
       FROM Teachers
       WHERE teacher_id = ?`,
      { replacements: [teacher_id] }
    );

    if (!result[0]) return null;

    const t = result[0];

    return {
      name: t.name || "not_provided",
      department: t.department || "not_provided",
      email: t.email || "not_provided",
      office_hours: t.office_hours || "not_provided",
    };
  }
}

module.exports = new student_view_service();