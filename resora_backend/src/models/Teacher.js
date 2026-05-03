const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db_config");
const Department = require("./Department");

const Teacher = sequelize.define("Teacher", {
  teacher_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  name: {
    type: DataTypes.STRING(150),  // ✅ Changed from 100
    allowNull: false,
  },

  email: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,  // ✅ Teacher email remains unique
  },

  department_id: {
    type: DataTypes.INTEGER,
    allowNull: true,  // ✅ Nullable in schema
  }

}, {
  tableName: "Teachers",
  timestamps: false,
});

Teacher.belongsTo(Department, { foreignKey: "department_id" });

module.exports = Teacher;