const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db_config");

const TimeSlot = sequelize.define("TimeSlot", {
  slot_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  department_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  semester: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  course_code: {
    type: DataTypes.STRING(150),  // ✅ Changed from STRING(20) to match Courses
    allowNull: false,
  },

  day: {
    type: DataTypes.STRING(10),
    allowNull: false,
  },

  start_time: {
    type: DataTypes.TIME,
    allowNull: false,
  },

  end_time: {
    type: DataTypes.TIME,
    allowNull: false,
  },

}, {
  tableName: "TimeSlots",
  timestamps: false,
});

module.exports = TimeSlot;