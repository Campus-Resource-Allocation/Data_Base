const { DataTypes } = require("sequelize");
const { sequelize } = require("../../config/db_config");

const Student = sequelize.define("Student", {
  roll_number: {
    type: DataTypes.STRING(20),
    primaryKey: true,
    allowNull: false,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  batch_year: {
    type: DataTypes.SMALLINT,
    allowNull: false,
  },
  section: {
    type: DataTypes.CHAR(2),
    allowNull: false,
  },
  department_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: "Departments",
      key: "department_id",
    },
    onUpdate: "CASCADE",
    onDelete: "NO ACTION",
  },
  enrollment_status: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: "Active",
    validate: {
      isIn: [["Active", "Inactive", "Graduated"]],
    },
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
    },
  },
},
{
  tableName: "Students",
  timestamps: false,
});

module.exports = Student;