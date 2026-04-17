const express = require("express");
const router = express.Router();
const adminController = require("../controllers/admin.controller");

// Create Admin
router.post("/", adminController.createAdmin);

module.exports = router;