const sql = require('mssql');
const sequelize = require('../../config/db_config');

async function getPool() {
  return sequelize.connectionManager.getConnection();
}
const BASE_QUERY = `
  SELECT
    s.schedule_id,
    s.section,
    s.batch_year,
    s.department_id,
    c.course_code,
    c.name        AS course_name,
    c.course_type,
    c.credit_hours,
    r.room_id,
    r.room_number,
    r.building,
    r.room_type,
    te.teacher_id,
    te.name       AS teacher_name,
    t.slot_id,
    t.day,
    t.start_time,
    t.end_time
  FROM      Schedules s
  JOIN Courses   c  ON c.course_code = s.course_code
  JOIN Rooms     r  ON r.room_id     = s.room_id
  JOIN Teachers  te ON te.teacher_id = s.teacher_id
  JOIN TimeSlots t  ON t.slot_id     = s.slot_id
`;
async function clear_old_data() {
  const pool = await getPool();

  await pool.request().query(`
    DELETE FROM Bookings;
    DELETE FROM Schedules;
    DELETE FROM TimeSlots;
    DELETE FROM Courses;
    DELETE FROM Rooms;
    DELETE FROM Teachers;
    DELETE FROM Departments;
    DELETE FROM TAs;
  `);
}
// ---------------- INSERT ----------------

async function insert_timeslot(req, timeslot) {
  req.input('ts_department_id', sql.Int, timeslot.department_id);
  req.input('ts_semester', sql.Int, timeslot.semester);
  req.input('ts_course_code', sql.VarChar(20), timeslot.course_code);
  req.input('ts_day', sql.VarChar(10), timeslot.day);
  req.input('ts_start_time', sql.Time, timeslot.start_time);
  req.input('ts_end_time', sql.Time, timeslot.end_time);

  const result = await req.query(`
    INSERT INTO TimeSlots (department_id, semester, course_code, day, start_time, end_time)
    OUTPUT INSERTED.slot_id
    VALUES (@ts_department_id, @ts_semester, @ts_course_code, @ts_day, @ts_start_time, @ts_end_time)
  `);

  return result.recordset[0].slot_id;
}

async function insert_schedule(req, schedule, slot_id) {
  req.input('sc_course_code', sql.VarChar(20), schedule.course_code);
  req.input('sc_room_id', sql.Int, schedule.room_id);
  req.input('sc_teacher_id', sql.Int, schedule.teacher_id);
  req.input('sc_slot_id', sql.Int, slot_id);
  req.input('sc_section', sql.VarChar(5), schedule.section);
  req.input('sc_batch_year', sql.SmallInt, schedule.batch_year);
  req.input('sc_department_id', sql.Int, schedule.department_id);

  const result = await req.query(`
    INSERT INTO Schedules (course_code, room_id, teacher_id, slot_id, section, batch_year, department_id)
    OUTPUT INSERTED.schedule_id
    VALUES (@sc_course_code, @sc_room_id, @sc_teacher_id, @sc_slot_id, @sc_section, @sc_batch_year, @sc_department_id)
  `);

  return result.recordset[0].schedule_id;
}

async function insert_all(pairs) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  const results = [];

  await transaction.begin();

  try {
    for (const { timeslot, schedule } of pairs) {

      const req1 = new sql.Request(transaction);
      const slot_id = await insert_timeslot(req1, timeslot);

      const req2 = new sql.Request(transaction);
      const sched_id = await insert_schedule(req2, schedule, slot_id);

      results.push({ schedule_id: sched_id, slot_id });
    }

    await transaction.commit();
    return results;

  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}

// ---------------- QUERIES ----------------

async function query_base(where_clause, bind_fn) {
  const pool = await getPool();
  const req = pool.request();
  bind_fn(req);

  const result = await req.query(`
    ${BASE_QUERY}
    ${where_clause}
    ORDER BY t.day, t.start_time
  `);

  return result.recordset;
}

async function get_student_info(student_id) {
  const pool = await getPool();
  const req = pool.request();

  req.input('student_id', sql.Int, student_id);

  const result = await req.query(`
    SELECT section, batch_year, department_id
    FROM Students
    WHERE student_id = @student_id
  `);

  return result.recordset[0] || null;
}

async function get_by_student(section, batch_year, department_id) {
  return query_base(
    'WHERE s.section = @section AND s.batch_year = @batch_year AND s.department_id = @department_id',
    req => {
      req.input('section', sql.VarChar(5), section);
      req.input('batch_year', sql.SmallInt, batch_year);
      req.input('department_id', sql.Int, department_id);
    }
  );
}

async function get_by_teacher(teacher_id) {
  return query_base(
    'WHERE s.teacher_id = @teacher_id',
    req => req.input('teacher_id', sql.Int, teacher_id)
  );
}

async function get_by_room(room_id) {
  return query_base(
    'WHERE s.room_id = @room_id',
    req => req.input('room_id', sql.Int, room_id)
  );
}

async function search(filters) {
  const pool = await getPool();
  const req = pool.request();
  const conditions = [];

  if (filters.day) {
    req.input('day', sql.VarChar(10), filters.day);
    conditions.push('t.day = @day');
  }

  if (filters.course_code) {
    req.input('course_code', sql.VarChar(20), filters.course_code);
    conditions.push('s.course_code = @course_code');
  }

  if (filters.section) {
    req.input('section', sql.VarChar(5), filters.section);
    conditions.push('s.section = @section');
  }

  if (filters.batch_year) {
    req.input('batch_year', sql.SmallInt, parseInt(filters.batch_year));
    conditions.push('s.batch_year = @batch_year');
  }

  if (filters.department_id) {
    req.input('department_id', sql.Int, parseInt(filters.department_id));
    conditions.push('s.department_id = @department_id');
  }

  if (filters.room_id) {
    req.input('room_id', sql.Int, parseInt(filters.room_id));
    conditions.push('s.room_id = @room_id');
  }

  if (filters.teacher_id) {
    req.input('teacher_id', sql.Int, parseInt(filters.teacher_id));
    conditions.push('s.teacher_id = @teacher_id');
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const result = await req.query(`
    ${BASE_QUERY}
    ${where}
    ORDER BY t.day, t.start_time
  `);

  return result.recordset;
}

module.exports = {
  insert_all,
  get_student_info,
  get_by_student,
  get_by_teacher,
  get_by_room,
  search
};