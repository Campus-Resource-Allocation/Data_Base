const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db_config");

const RoomBooking = sequelize.define("RoomBooking", {
  booking_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  teacher_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  room_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  room_type: {
    type: DataTypes.STRING(20),
    allowNull: false,  // ✅ Added
  },

  booking_date: {
    type: DataTypes.DATEONLY,  // ✅ Changed from DATE
    allowNull: false,
  },

  start_time: {
    type: DataTypes.TIME,
    allowNull: false,  // ✅ Added
  },

  end_time: {
    type: DataTypes.TIME,
    allowNull: false,  // ✅ Added
  },

  purpose: {
    type: DataTypes.STRING(30),  // ✅ Changed from STRING(255)
    allowNull: false,
  },

  status: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'Pending',
  },

  requested_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,  // ✅ Added
  },

  approved_by: {
    type: DataTypes.INTEGER,
    allowNull: true,  // ✅ Changed from booked_by
  },

}, {
  tableName: "RoomBookings",
  timestamps: false,
});

module.exports = RoomBooking;