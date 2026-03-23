const { DataTypes } = require("sequelize");
const { sequelize } = require("../../config/db_config");
 
const Room = sequelize.define("Room", {
  room_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  room_number: {
    type: DataTypes.STRING(3),
    allowNull: false,
    unique: true,
  },
  building: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  floor: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  capacity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 1 },
  },
  room_type: {
    type: DataTypes.STRING(20),
    allowNull: false,
    validate: {
      isIn: [["Seminar Hall", "Class Room", "Computer Lab", "Robotics Lab", "Electrical lab", "English Lab"]],
    },
  },
},
{
  tableName: "Rooms",
  timestamps: false,
});
 
module.exports = Room;
 