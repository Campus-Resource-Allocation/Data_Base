const { DataTypes } = require("sequelize");
const { sequelize } = require("../../config/db_config");
 
const Schedule = sequelize.define("Schedule", {
  schedule_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  course_code: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  room_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  teacher_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  slot_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  section: {
    type: DataTypes.CHAR(2),
    allowNull: false,
  },
  batch_year: {
    type: DataTypes.SMALLINT,
    allowNull: false,
  },
  department_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
},
{
  tableName: "Schedules",
  timestamps: false,
});
 
module.exports = Schedule;