const { DataTypes } = require("sequelize");
const { sequelize } = require("../../config/db_config");
 
const Course = sequelize.define("Course", {
  course_code: {
    type: DataTypes.STRING(20),
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  credit_hours: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 1 },
  },
  department_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  course_type: {
    type: DataTypes.STRING(10),
    allowNull: false,
    validate: { isIn: [["Theory", "Lab"]] },
  },
  semester: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 1, max: 8 },
  },
},
{
  tableName: "Courses",
  timestamps: false,
});
 
module.exports = Course;