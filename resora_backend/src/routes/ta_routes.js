const express = require("express");
const router = express.Router();
const taController = require("../controllers/ta_controller");
router.post("/", taController.createTA);
router.delete("/:id", taController.deleteTA);
module.exports = router;