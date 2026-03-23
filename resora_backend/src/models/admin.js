const { DataTypes } = require("sequelize");
const { sequelize } = require("../../config/db_config");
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
  tableName: "Admins",
  timestamps: false,
});

// Admin is a User
Admin.belongsTo(User, { foreignKey: "user_id" });
User.hasOne(Admin, { foreignKey: "user_id" });

module.exports = Admin;