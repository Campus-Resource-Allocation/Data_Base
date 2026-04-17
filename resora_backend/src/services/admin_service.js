const User = require("../models/User");
const Admin = require("../models/Admin");

exports.createAdmin = async ({ name, email, password }) => {
  try {
    // 1. Create user
    const user = await User.create({
      email,
      password_hash: password, // later bcrypt
      role: "Admin",
      reference_id: 0
    });

    // 2. Create admin
    const admin = await Admin.create({
      name,
      user_id: user.user_id
    });

    return {
      success: true,
      data: admin
    };

  } catch (err) {
    throw new Error(err.message);
  }
};