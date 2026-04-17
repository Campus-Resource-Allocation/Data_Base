const express = require("express");
const router = express.Router();
const teacherController = require("../controllers/teacher_controller");

router.post("/", teacherController.createTeacher);
router.delete("/:id", teacherController.deleteTeacher);

module.exports = router;