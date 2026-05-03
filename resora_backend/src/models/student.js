const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db_config");
const Department = require("./Department");

const Student = sequelize.define("Student", {
  student_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  roll_number: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true,
  },

  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },

  batch_year: {
    type: DataTypes.SMALLINT,
    allowNull: false,
  },

  semester: {
    type: DataTypes.INTEGER,
    allowNull: true,  // ✅ Added semester field
  },

  section: {
    type: DataTypes.STRING(50),  // ✅ Changed from STRING(5)
    allowNull: false,
  },

  department_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  enrollment_status: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'Active',
  },

  email: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,  // ✅ Student email remains unique
  },

}, {
  tableName: "Students",
  timestamps: false,
});

Student.belongsTo(Department, { foreignKey: "department_id" });

module.exports = Student;