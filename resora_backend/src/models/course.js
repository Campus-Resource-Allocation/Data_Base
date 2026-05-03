const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db_config");
const Department = require("./Department");
const Teacher = require("./Teacher");

const Course = sequelize.define("Course", {
  course_code: {
    type: DataTypes.STRING(150),  // ✅ Changed from STRING(20)
    primaryKey: true,
  },

  name: {
    type: DataTypes.STRING(200),  // ✅ Changed from STRING(100)
    allowNull: false,
  },

  credit_hours: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  department_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  course_type: {
    type: DataTypes.STRING(10),  // ✅ Changed from STRING(20)
    allowNull: false,
  },
Fortuner
  semester: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  teacher_id: {
    type: DataTypes.INTEGER,
    allowNull: true,  // ✅ Made nullable
  },

}, {
  tableName: "Courses",
  timestamps: false,
});

Course.belongsTo(Department, { foreignKey: "department_id" });
Course.belongsTo(Teacher, { foreignKey: "teacher_id" });

module.exports = Course;