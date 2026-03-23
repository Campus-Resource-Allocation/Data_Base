const { DataTypes } = require("sequelize");
const { sequelize } = require("../../config/db_config");
const User = require("../user/User");

const Teacher = sequelize.define("Teacher", {
  teacher_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  department_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
  },
  is_available: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
},
{
  tableName: "Teachers",
  timestamps: false,
});

// Inheritance: Teacher is a User with role "Teacher"
// reference_id in Users maps to teacher_id in Teachers
Teacher.belongsTo(User, { foreignKey: "reference_id", constraints: false });
User.hasOne(Teacher, { foreignKey: "reference_id", constraints: false });

// Association: Teacher belongs to a Department
Teacher.belongsTo(
  sequelize.models.Department || { tableName: "Departments" },
  {
    foreignKey: "department_id",
    onDelete: "SET NULL",
    onUpdate: "CASCADE",
  }
);

module.exports = Teacher;