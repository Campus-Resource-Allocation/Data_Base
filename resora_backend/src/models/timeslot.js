
const { DataTypes } = require("sequelize");
const { sequelize } = require("../../config/db_config");
 
const TimeSlot = sequelize.define("TimeSlot", {
  slot_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  day: {
    type: DataTypes.STRING(10),
    allowNull: false,
    validate: {
      isIn: [["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]],
    },
  },
  start_time: {
    type: DataTypes.TIME,
    allowNull: false,
  },
  end_time: {
    type: DataTypes.TIME,
    allowNull: false,
  },
},
{
  tableName: "TimeSlots",
  timestamps: false,
});
 
module.exports = TimeSlot;