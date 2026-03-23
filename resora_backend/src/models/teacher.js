const { DataTypes } = require("sequelize");
const { sequelize } = require("../../config/db_config");
 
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
 
module.exports = Teacher;
 