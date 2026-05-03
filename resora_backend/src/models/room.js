const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db_config");

const Room = sequelize.define("Room", {
  room_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  room_number: {
    type: DataTypes.STRING(100),  // ✅ Changed from STRING(20)
    allowNull: false,
    unique: true,
  },

  building: {
    type: DataTypes.STRING(100),  // ✅ Changed from STRING(50)
    allowNull: false,
  },

  floor: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  capacity: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  room_type: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },

}, {
  tableName: "Rooms",
  timestamps: false,
});

module.exports = Room;