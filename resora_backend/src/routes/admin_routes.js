const express = require("express");
const router = express.Router();
const adminController = require("../controllers/admin_controller");

// Create Admin
router.post("/", admin_controller.createAdmin);

module.exports = router;