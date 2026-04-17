const taService = require("../services/ta_service");
exports.createTA = async (req, res) => {
  try {
    const result = await taService.createTA(req.body);
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
exports.deleteTA = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await taService.deleteTA(id);
    res.status(200).json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};