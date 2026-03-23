const { Sequelize } = require("sequelize");
require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const sequelize = new Sequelize(
  "Resora",      // database
  "sa",          // user
  process.env.DB_PASSWORD,  // password
  {
    host: "localhost",
    port: 1433,
    dialect: "mssql",
    dialectOptions: {
      options: {
        trustServerCertificate: true,
        encrypt: false,
      },
    },
    logging: false,
  }
);

sequelize.authenticate()
  .then(() => console.log("✅ Connected to SQL Server"))
  .catch(err => {
    console.error("❌ Connection failed:", err.message);
    process.exit(1);
  });

module.exports = { sequelize };