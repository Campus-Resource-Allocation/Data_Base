const sql = require("mssql");
const bcrypt = require("bcrypt");

// ✅ AZURE SQL DATABASE CONFIG
const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT),
  database: process.env.DB_NAME,
  options: {
    encrypt: true,
    trustServerCertificate: false
  }
};

async function getPool() {
  return await sql.connect(dbConfig);
}

function normalizeTime(t) {
  if (!t) return null;
  if (typeof t !== "string") t = String(t);
  t = t.trim();

  if (/^\d{2}:\d{2}$/.test(t)) return t + ":00";
  if (/^\d{2}:\d{2}:\d{2}$/.test(t)) return t;

  return null;
}

// ✅ Convert database TIME value to "HH:MM:SS" string
function timeToString(val) {
  if (!val) return null;
  if (typeof val === "string") return normalizeTime(val);
  // SQL Server TIME comes back as Date object
  if (val instanceof Date) {
    const h = String(val.getUTCHours()).padStart(2, "0");
    const m = String(val.getUTCMinutes()).padStart(2, "0");
    const s = String(val.getUTCSeconds()).padStart(2, "0");
    return `${h}:${m}:${s}`;
  }
  return String(val);
}

// ✅ Extract semester from section string (e.g., BCS-6A → 6)
function extractSemester(section) {
  if (!section) return 1;
  const match = section.match(/\d+/);
  return match ? parseInt(match[0]) : 1;
}

// ✅ CHUNK HELPER - Process in batches
async function processInChunks(items, chunkSize, processFn) {
  const itemsArray = Array.from(items);
  for (let i = 0; i < itemsArray.length; i += chunkSize) {
    const chunk = itemsArray.slice(i, i + chunkSize);
    await processFn(chunk, i);
  }
}

async function insert_all(finalData) {
  try {
    const pool = await getPool();

    const plainPassword = "12345678";
    const passwordHash = await bcrypt.hash(plainPassword, 10);

    console.log("🗑️  Starting complete database cleanup...");

    await pool.request().query(`
      DELETE FROM RoomBookings;
      DELETE FROM LoginSessions WHERE user_id IN (SELECT user_id FROM Users WHERE role != 'Admin');
      DELETE FROM Schedules;
      DELETE FROM TimeSlots;
      DELETE FROM Courses;
      DELETE FROM Rooms;
      DELETE FROM TAs;
      DELETE FROM Users WHERE role != 'Admin';
      DELETE FROM Students;
      DELETE FROM Teachers;
      DELETE FROM Departments;
    `);

    console.log("✅ Complete cleanup done!\n");

    // ========================================
    // STEP 1: COLLECT UNIQUE DATA
    // ========================================
    console.log("📊 Collecting unique data...");

    const uniqueDepartments = new Set();
    const uniqueTeachers = new Map();
    const uniqueRooms = new Map();
    const uniqueCourses = new Map();

    for (const row of finalData) {
      let { department_name, teacher_name, course_name, course_code, room_number, section } = row;

      if (!department_name || !course_code || !room_number) continue;

      uniqueDepartments.add(department_name.trim());

      if (teacher_name) {
        teacher_name = teacher_name.trim();
        const key = `${teacher_name}|${department_name}`;

        if (!uniqueTeachers.has(key)) {
          const deptAbbr = department_name.substring(0, 3).toLowerCase().replace(/\s+/g, "");
          const baseName = teacher_name.toLowerCase().replace(/\s+/g, ".");
          const email = `${baseName}.${deptAbbr}@uni.edu`;

          uniqueTeachers.set(key, {
            name: teacher_name,
            email,
            department: department_name
          });
        }
      }

      const normalizedRoom = room_number.toLowerCase().trim();
      if (!uniqueRooms.has(normalizedRoom)) {
        let room_type = "Class Room";
        if (normalizedRoom.includes("lab")) {
          room_type = "Computer Lab";
        }
        uniqueRooms.set(normalizedRoom, { type: room_type });
      }

      if (!uniqueCourses.has(course_code)) {
        uniqueCourses.set(course_code, {
          name: course_name || course_code,
          department: department_name,
          teacher: teacher_name,
          section: section
        });
      }
    }

    console.log(`   📌 Departments: ${uniqueDepartments.size}`);
    console.log(`   📌 Teachers: ${uniqueTeachers.size}`);
    console.log(`   📌 Rooms: ${uniqueRooms.size}`);
    console.log(`   📌 Courses: ${uniqueCourses.size}`);

    // ========================================
    // STEP 2: BULK INSERT DEPARTMENTS
    // ========================================
    console.log("\n📥 Inserting Departments (chunked)...");

    await processInChunks(uniqueDepartments, 10, async (chunk, offset) => {
      for (const dept of chunk) {
        await pool.request()
          .input("name", sql.VarChar(100), dept)
          .query(`INSERT INTO Departments (name) VALUES (@name)`);
      }
      console.log(`   ✓ Inserted departments ${offset + 1}-${offset + chunk.length}`);
    });

    console.log(`✅ Inserted ${uniqueDepartments.size} departments`);

    const deptMap = new Map();
    const deptResult = await pool.request().query(`SELECT department_id, name FROM Departments`);
    for (const row of deptResult.recordset) {
      deptMap.set(row.name, row.department_id);
    }

    // ========================================
    // STEP 3: BULK INSERT TEACHERS
    // ========================================
    console.log("\n📥 Inserting Teachers (chunked)...");

    let teacherCount = 0;
    await processInChunks(uniqueTeachers, 20, async (chunk, offset) => {
      for (const [key, data] of chunk) {
        const deptId = deptMap.get(data.department);
        if (!deptId) continue;

        await pool.request()
          .input("name", sql.VarChar(150), data.name)
          .input("email", sql.VarChar(100), data.email)
          .input("department_id", sql.Int, deptId)
          .query(`INSERT INTO Teachers (name, department_id, email) VALUES (@name, @department_id, @email)`);

        teacherCount++;
      }
      console.log(`   ✓ Inserted teachers ${offset + 1}-${offset + chunk.length}`);
    });

    console.log(`✅ Inserted ${teacherCount} teachers`);

    const teacherMap = new Map();
    const teacherResult = await pool.request().query(`
      SELECT t.teacher_id, t.name, d.name as dept_name
      FROM Teachers t
      JOIN Departments d ON t.department_id = d.department_id
    `);
    for (const row of teacherResult.recordset) {
      const key = `${row.name}|${row.dept_name}`;
      teacherMap.set(key, row.teacher_id);
    }

    // ========================================
    // STEP 4: INSERT TEACHER USERS
    // ========================================
    console.log("\n📥 Creating teacher user accounts (chunked)...");

    await processInChunks(uniqueTeachers, 20, async (chunk, offset) => {
      for (const [key, data] of chunk) {
        const teacherId = teacherMap.get(key);
        if (!teacherId) continue;

        await pool.request()
          .input("name", sql.VarChar(100), data.name)
          .input("email", sql.VarChar(100), data.email)
          .input("password_hash", sql.VarChar(255), passwordHash)
          .input("role", sql.VarChar(10), "Teacher")
          .input("reference_id", sql.Int, teacherId)
          .query(`
            INSERT INTO Users (name, email, password_hash, role, reference_id)
            VALUES (@name, @email, @password_hash, @role, @reference_id)
          `);
      }
      console.log(`   ✓ Created user accounts ${offset + 1}-${offset + chunk.length}`);
    });

    console.log(`✅ Created ${uniqueTeachers.size} teacher accounts`);

    // ========================================
    // STEP 5: BULK INSERT ROOMS
    // ========================================
    console.log("\n📥 Inserting Rooms (chunked)...");

    await processInChunks(uniqueRooms, 20, async (chunk, offset) => {
      for (const [roomNumber, data] of chunk) {
        await pool.request()
          .input("room_number", sql.VarChar(100), roomNumber)
          .input("building", sql.VarChar(100), "Campus")
          .input("floor", sql.Int, 1)
          .input("capacity", sql.Int, 60)
          .input("room_type", sql.VarChar(20), data.type)
          .query(`
            INSERT INTO Rooms (room_number, building, floor, capacity, room_type)
            VALUES (@room_number, @building, @floor, @capacity, @room_type)
          `);
      }
      console.log(`   ✓ Inserted rooms ${offset + 1}-${offset + chunk.length}`);
    });

    console.log(`✅ Inserted ${uniqueRooms.size} rooms`);

    const roomMap = new Map();
    const roomResult = await pool.request().query(`SELECT room_id, room_number FROM Rooms`);
    for (const row of roomResult.recordset) {
      roomMap.set(row.room_number.toLowerCase().trim(), row.room_id);
    }

    // ========================================
    // STEP 6: BULK INSERT COURSES
    // ========================================
    console.log("\n📥 Inserting Courses (chunked)...");

    await processInChunks(uniqueCourses, 20, async (chunk, offset) => {
      for (const [courseCode, data] of chunk) {
        const deptId = deptMap.get(data.department);
        const teacherKey = data.teacher ? `${data.teacher}|${data.department}` : null;
        const teacherId = teacherKey ? teacherMap.get(teacherKey) : null;

        if (!deptId) continue;

        const semester = extractSemester(data.section);

        await pool.request()
          .input("course_code", sql.VarChar(150), courseCode)
          .input("name", sql.VarChar(200), data.name)
          .input("credit_hours", sql.Int, 3)
          .input("department_id", sql.Int, deptId)
          .input("course_type", sql.VarChar(10), "Theory")
          .input("semester", sql.Int, semester)
          .input("teacher_id", sql.Int, teacherId)
          .query(`
            INSERT INTO Courses (course_code, name, credit_hours, department_id, course_type, semester, teacher_id)
            VALUES (@course_code, @name, @credit_hours, @department_id, @course_type, @semester, @teacher_id)
          `);
      }
      console.log(`   ✓ Inserted courses ${offset + 1}-${offset + chunk.length}`);
    });

    console.log(`✅ Inserted ${uniqueCourses.size} courses`);

    // ========================================
    // STEP 7: INSERT TIMESLOTS & SCHEDULES
    // ========================================
    console.log("\n📥 Inserting TimeSlots and Schedules...");

    // ── PHASE 1: Collect unique timeslots ──
    const uniqueSlots = new Map();

    for (const row of finalData) {
      let { department_name, course_code, day, start_time, end_time, section } = row;

      start_time = normalizeTime(start_time);
      end_time = normalizeTime(end_time);

      if (!department_name || !course_code || !day || !start_time || !end_time) continue;

      const department_id = deptMap.get(department_name.trim());
      if (!department_id) continue;

      const semester = extractSemester(section);

      const slotKey = `${department_id}-${course_code}-${day}-${start_time}`;

      if (!uniqueSlots.has(slotKey)) {
        uniqueSlots.set(slotKey, {
          department_id,
          course_code,
          day,
          start_time,
          end_time,
          semester
        });
      }
    }

    console.log(`   📌 Unique TimeSlots to insert: ${uniqueSlots.size}`);

    // ── PHASE 2: Bulk insert timeslots ──
    let slotCount = 0;
    await processInChunks(uniqueSlots, 30, async (chunk, offset) => {
      for (const [key, slot] of chunk) {
        await pool.request()
          .input("department_id", sql.Int, slot.department_id)
          .input("semester", sql.Int, slot.semester)
          .input("course_code", sql.VarChar(150), slot.course_code)
          .input("day", sql.VarChar(10), slot.day)
          .input("start_time", sql.VarChar(20), slot.start_time)
          .input("end_time", sql.VarChar(20), slot.end_time)
          .query(`
            INSERT INTO TimeSlots (department_id, semester, course_code, day, start_time, end_time)
            VALUES (@department_id, @semester, @course_code, @day, @start_time, @end_time)
          `);
        slotCount++;
      }
      console.log(`   ✓ Inserted timeslots ${offset + 1}-${offset + chunk.length}`);
    });

    console.log(`✅ Inserted ${slotCount} timeslots`);

    // ── PHASE 3: Get all slot IDs and build lookup map ──
    const slotMap = new Map();
    const allSlots = await pool.request().query(`
      SELECT slot_id, department_id, course_code, day, start_time
      FROM TimeSlots
    `);

    for (const row of allSlots.recordset) {
      // ✅ Convert database TIME to string so keys match
      const startStr = timeToString(row.start_time);
      const key = `${row.department_id}-${row.course_code}-${row.day}-${startStr}`;
      slotMap.set(key, row.slot_id);
    }

    console.log(`✅ Retrieved ${slotMap.size} slot IDs`);

    // ── PHASE 4: Prepare schedules from Excel data ──
    const schedulesToInsert = [];
    const schedulesSeen = new Set();

    for (const row of finalData) {
      let {
        department_name,
        teacher_name,
        course_code,
        room_number,
        day,
        start_time,
        section
      } = row;

      // Extract only last part of section for DB (e.g., BCS-6A → 6A)
      if (section && section.includes("-")) {
        section = section.split("-").pop();
      }

      section = section?.trim();
      start_time = normalizeTime(start_time);

      if (!department_name || !course_code || !room_number || !day || !start_time || !section) continue;

      department_name = department_name.trim();
      teacher_name = teacher_name ? teacher_name.trim() : null;
      room_number = room_number.toLowerCase().trim();

      const department_id = deptMap.get(department_name);
      const teacherKey = teacher_name ? `${teacher_name}|${department_name}` : null;
      const teacher_id = teacherKey ? teacherMap.get(teacherKey) : null;
      const room_id = roomMap.get(room_number);

      if (!department_id || !room_id) continue;

      const slotKey = `${department_id}-${course_code}-${day}-${start_time}`;
      const slot_id = slotMap.get(slotKey);

      if (!slot_id) {
        // Debug: log missing slot
        console.log(`   ⚠️  No slot found for key: ${slotKey}`);
        continue;
      }

      const scheduleKey = `${department_id}-${section}-${slot_id}`;
      if (!schedulesSeen.has(scheduleKey)) {
        schedulesToInsert.push({
          course_code,
          room_id,
          teacher_id,
          slot_id,
          section,
          department_id
        });
        schedulesSeen.add(scheduleKey);
      }
    }

    console.log(`   📌 Schedules to insert: ${schedulesToInsert.length}`);

    // ── PHASE 5: Insert schedules ──
    let scheduleCount = 0;
    await processInChunks(schedulesToInsert, 30, async (chunk, offset) => {
      for (const schedule of chunk) {
        await pool.request()
          .input("course_code", sql.VarChar(150), schedule.course_code)
          .input("room_id", sql.Int, schedule.room_id)
          .input("teacher_id", sql.Int, schedule.teacher_id)
          .input("slot_id", sql.Int, schedule.slot_id)
          .input("section", sql.VarChar(50), schedule.section)
          .input("department_id", sql.Int, schedule.department_id)
          .query(`
            INSERT INTO Schedules (course_code, room_id, teacher_id, slot_id, section, department_id)
            VALUES (@course_code, @room_id, @teacher_id, @slot_id, @section, @department_id)
          `);
        scheduleCount++;
      }
      console.log(`   ✓ Inserted schedules ${offset + 1}-${offset + chunk.length}`);
    });

    console.log(`✅ Inserted ${scheduleCount} schedules`);

    console.log("\n🎉 Timetable upload completed successfully!");

    return {
      message: "Timetable uploaded successfully",
      summary: {
        departments: uniqueDepartments.size,
        teachers: uniqueTeachers.size,
        rooms: uniqueRooms.size,
        courses: uniqueCourses.size,
        timeslots: slotCount,
        schedules: scheduleCount
      }
    };

  } catch (err) {
    console.error("❌ Insert Error:", err);
    throw err;
  }
}

module.exports = {
  insert_all
};