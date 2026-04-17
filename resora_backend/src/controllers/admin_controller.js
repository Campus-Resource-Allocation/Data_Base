const adminService = require("../services/admin.service");

exports.createAdmin = async (req, res) => {
  try {
    const result = await adminService.createAdmin(req.body);

    res.status(201).json(result);

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
};