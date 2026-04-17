const { DataTypes } = require("sequelize");
const sequelize = require("../../config/db_config");
const User = require("./User");

const Admin = sequelize.define("Admin", {
  admin_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },

  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  }

}, {
  tableName: "Admins",
  timestamps: false,
});

// Relation
Admin.belongsTo(User, { foreignKey: "user_id" });
User.hasOne(Admin, { foreignKey: "user_id" });

module.exports = Admin;