const teacherService = require("../services/teacher_service");
exports.createTeacher = async (req, res) => {
  try {
    const result = await teacherService.createTeacher(req.body);
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
exports.deleteTeacher = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await teacherService.deleteTeacher(id);
    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};