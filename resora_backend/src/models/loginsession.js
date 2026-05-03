const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db_config");

const LoginSession = sequelize.define("LoginSession", {
  session_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  token: {
    type: DataTypes.STRING(255),  // ✅ Changed from TEXT
    allowNull: false,
    unique: true,
  },

  login_time: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },

  expires_at: {
    type: DataTypes.DATE,
    allowNull: false,
  },

  is_active: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },

}, {
  tableName: "LoginSessions",
  timestamps: false,
});

module.exports = LoginSession;