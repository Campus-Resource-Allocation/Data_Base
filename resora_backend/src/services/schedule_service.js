const file_svc      = require('./file_service');
const llm_svc       = require('./llm_service');
const transform_svc = require('./transform_service');
const insert_svc    = require('./insert_service');

async function process_upload(body) {
  try {
    const raw = file_svc.from_body(body);

    if (!raw || !raw.length) {
      throw new Error("No data provided");
    }

    // 🔥 ADD THIS
    await insert_svc.clear_old_data();

    const cleaned = process.env.USE_LLM === 'true'
      ? await llm_svc.clean_data(raw)
      : raw;

    const pairs = transform_svc.transform(cleaned);

    return await insert_svc.insert_all(pairs);

  } catch (err) {
    throw new Error("Schedule processing failed: " + err.message);
  }
}


async function get_student_schedule(student_id) {
  const student = await insert_svc.get_student_info(student_id);

  if (!student) return null;

  const { section, batch_year, department_id } = student;

  return insert_svc.get_by_student(section, batch_year, department_id);
}

async function get_teacher_schedule(teacher_id) {
  return insert_svc.get_by_teacher(teacher_id);
}

async function get_room_schedule(room_id) {
  return insert_svc.get_by_room(room_id);
}

async function class_locator(filters) {
  return insert_svc.search(filters);
}

module.exports = {
  process_upload,
  get_student_schedule,
  get_teacher_schedule,
  get_room_schedule,
  class_locator
};