const express = require("express");
const router = express.Router();

const upload = require("../middleware/upload_middleware");
const timetable_controller = require("../controllers/timetable_controller");

router.post(
  "/upload",
  upload.single("file"),   // field name must be "file"
  timetable_controller.upload_timetable
);
router.get("/upload", (req, res) => {
  res.send("Use POST request with file");
});

module.exports = router;