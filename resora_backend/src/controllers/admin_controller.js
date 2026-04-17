const adminService = require("../services/admin_service");

exports.createAdmin = async (req, res) => {
  try {
    const result = await admin_service.createAdmin(req.body);

    res.status(201).json(result);

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
};