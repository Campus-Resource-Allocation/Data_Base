const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db_config");

const User = sequelize.define("User", {
  user_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  name: {
    type: DataTypes.STRING(100),
    allowNull: false,  // ✅ Added name field
  },

  email: {
    type: DataTypes.STRING(100),
    allowNull: false,
    // ✅ Removed unique constraint (allows multiple roles)
  },

  password_hash: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },

  role: {
    type: DataTypes.ENUM("Admin", "Teacher", "Student", "TA"),
    allowNull: false,
  },

  reference_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  }

}, {
  tableName: "Users",
  timestamps: false,
});

module.exports = User;