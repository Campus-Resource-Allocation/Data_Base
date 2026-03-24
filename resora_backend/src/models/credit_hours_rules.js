const { DataTypes } = require("sequelize");
const { sequelize } = require("../../config/db_config");

const CreditHourRules = sequelize.define("CreditHourRules", {
  credit_hours: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    validate: { min: 1 },
  },
  duration_minutes: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 1 },
  },
},
{
  tableName: "CreditHourRules",
  timestamps: false,
});

module.exports = CreditHourRules;