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
  
  console.log("Old data cleared ✅");
}

async function insert_all(structured_data) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);

  await transaction.begin();

  try {
    await clear_old_data();

    const dept_map = new Map();
    const teacher_map = new Map();
    const room_map = new Map();

    // 1. INSERT DEPARTMENTS
    for (const dept of structured_data.departments) {
      const req = new sql.Request(transaction);
      req.input('name', sql.VarChar(100), dept.name);

      const result = await req.query(`
        INSERT INTO Departments (name)
        OUTPUT INSERTED.department_id
        VALUES (@name)
      `);

      dept_map.set(dept.name, result.recordset[0].department_id);
    }
    console.log(`Inserted ${dept_map.size} departments ✅`);

    // 2. INSERT TEACHERS
    for (const teacher of structured_data.teachers) {
      const req = new sql.Request(transaction);
      req.input('name', sql.VarChar(100), teacher.name);
      req.input('email', sql.VarChar(100), teacher.email);
      req.input('department_id', sql.Int, dept_map.get(teacher.department_name));

      const result = await req.query(`
        INSERT INTO Teachers (name, email, department_id)
        OUTPUT INSERTED.teacher_id
        VALUES (@name, @email, @department_id)
      `);

      teacher_map.set(teacher.name, result.recordset[0].teacher_id);
    }
    console.log(`Inserted ${teacher_map.size} teachers ✅`);

    // 3. INSERT ROOMS
    for (const room of structured_data.rooms) {
      const req = new sql.Request(transaction);
      req.input('room_number', sql.VarChar(3), room.room_number);
      req.input('building', sql.VarChar(100), room.building);
      req.input('floor', sql.Int, room.floor);
      req.input('capacity', sql.Int, room.capacity);
      req.input('room_type', sql.VarChar(20), room.room_type);

      const result = await req.query(`
        INSERT INTO Rooms (room_number, building, floor, capacity, room_type)
        OUTPUT INSERTED.room_id
        VALUES (@room_number, @building, @floor, @capacity, @room_type)
      `);

      room_map.set(room.room_number, result.recordset[0].room_id);
    }
    console.log(`Inserted ${room_map.size} rooms ✅`);

    // 4. INSERT COURSES
    for (const course of structured_data.courses) {
      const req = new sql.Request(transaction);
      req.input('course_code', sql.VarChar(20), course.course_code);
      req.input('name', sql.VarChar(100), course.name);
      req.input('credit_hours', sql.Int, course.credit_hours);
      req.input('course_type', sql.VarChar(10), course.course_type);
      req.input('semester', sql.Int, course.semester);
      req.input('department_id', sql.Int, dept_map.get(course.department_name));
      req.input('teacher_id', sql.Int, teacher_map.get(course.teacher_name));

      await req.query(`
        INSERT INTO Courses (course_code, name, credit_hours, course_type, semester, department_id, teacher_id)
        VALUES (@course_code, @name, @credit_hours, @course_type, @semester, @department_id, @teacher_id)
      `);
    }
    console.log(`Inserted ${structured_data.courses.length} courses ✅`);

    // 5. INSERT TIMESLOTS + SCHEDULES
    let schedule_count = 0;
    for (const sched of structured_data.schedules) {
      const dept_id = dept_map.get(sched.department_name);
      const teacher_id = teacher_map.get(sched.teacher_name);
      const room_id = room_map.get(sched.room_number);

      // Insert TimeSlot
      const ts_req = new sql.Request(transaction);
      ts_req.input('department_id', sql.Int, dept_id);
      ts_req.input('semester', sql.Int, sched.semester);
      ts_req.input('course_code', sql.VarChar(20), sched.course_code);
      ts_req.input('day', sql.VarChar(10), sched.day);
      ts_req.input('start_time', sql.Time, sched.start_time);
      ts_req.input('end_time', sql.Time, sched.end_time);

      const ts_result = await ts_req.query(`
        INSERT INTO TimeSlots (department_id, semester, course_code, day, start_time, end_time)
        OUTPUT INSERTED.slot_id
        VALUES (@department_id, @semester, @course_code, @day, @start_time, @end_time)
      `);

      const slot_id = ts_result.recordset[0].slot_id;

      // Insert Schedule
      const sc_req = new sql.Request(transaction);
      sc_req.input('course_code', sql.VarChar(20), sched.course_code);
      sc_req.input('room_id', sql.Int, room_id);
      sc_req.input('teacher_id', sql.Int, teacher_id);
      sc_req.input('slot_id', sql.Int, slot_id);
      sc_req.input('section', sql.VarChar(5), sched.section);
      sc_req.input('batch_year', sql.SmallInt, sched.batch_year);
      sc_req.input('department_id', sql.Int, dept_id);

      await sc_req.query(`
        INSERT INTO Schedules (course_code, room_id, teacher_id, slot_id, section, batch_year, department_id)
        VALUES (@course_code, @room_id, @teacher_id, @slot_id, @section, @batch_year, @department_id)
      `);

      schedule_count++;
    }
    console.log(`Inserted ${schedule_count} schedules ✅`);

    await transaction.commit();
    console.log("Transaction committed ✅");

    return {
      departments: dept_map.size,
      teachers: teacher_map.size,
      rooms: room_map.size,
      courses: structured_data.courses.length,
      schedules: schedule_count
    };

  } catch (err) {
    await transaction.rollback();
    console.error("Insert failed, rolled back ❌", err.message);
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