const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db_config");

const TA = sequelize.define("TA", {
  ta_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  roll_number: {
    type: DataTypes.STRING(20),
    allowNull: false,
    // ✅ Removed unique constraint
  },

  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },

  email: {
    type: DataTypes.STRING(100),
    allowNull: false,
    // ✅ Removed unique constraint
  },

  department_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  teacher_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

}, {
  tableName: "TAs",
  timestamps: false,
});

module.exports = TA;