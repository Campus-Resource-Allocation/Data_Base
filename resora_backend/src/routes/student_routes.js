const express = require("express");
const router = express.Router();
const studentController = require("../controllers/student_controller");
router.post("/", studentController.createStudent);
router.delete("/:id", studentController.deleteStudent);
module.exports = router;