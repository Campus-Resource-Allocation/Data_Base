const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db_config");

const Schedule = sequelize.define("Schedule", {
  schedule_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  course_code: {
    type: DataTypes.STRING(150),  // ✅ Changed from STRING(20)
    allowNull: false,
  },

  room_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  teacher_id: {
    type: DataTypes.INTEGER,
    allowNull: true,  // ✅ Made nullable
  },

  slot_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  section: {
    type: DataTypes.STRING(50),  // ✅ Changed from STRING(5)
    allowNull: false,
  },

  department_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  // ✅ batch_year REMOVED from schema

}, {
  tableName: "Schedules",
  timestamps: false,
});

module.exports = Schedule;