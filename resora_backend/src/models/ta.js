const { DataTypes } = require("sequelize");
const { sequelize } = require("../../config/db_config");

const TA = sequelize.define("TA", {
    ta_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    roll_number: {
        type: DataTypes.STRING(20),
        allowNull: false,
        unique: true,
        references: {
            model: "Students",
            key: "roll_number",
        },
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
    department_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: "Departments",
            key: "department_id",
        },
    },
},
{
    tableName: "TAs",
    timestamps: false,
});

module.exports = TA;