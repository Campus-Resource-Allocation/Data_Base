const { DataTypes } = require("sequelize");
const { sequelize } = require("../../config/db_config");

const Booking = sequelize.define("Booking", {
  booking_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  room_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  teacher_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  slot_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  booking_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  purpose: {
    type: DataTypes.STRING(30),
    allowNull: false,
    validate: {
      isIn: [["Makeup Class", "Assignment Evaluation", "Lab Session", "Quiz/Test"]],
    },
  },
  booked_by: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  status: {
    type: DataTypes.STRING(10),
    allowNull: false,
    defaultValue: "Pending",
    validate: {
      isIn: [["Pending", "Confirmed", "Cancelled"]],
    },
  },
},
{
  tableName: "Bookings",
  timestamps: false,
});

module.exports = Booking;