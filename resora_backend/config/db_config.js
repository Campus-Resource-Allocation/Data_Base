const { Sequelize } = require("sequelize");
require("dotenv").config({ path: require("path").join(__dirname, "../.env") });

// ============================================================
// VALIDATE ENVIRONMENT VARIABLES
// ============================================================
const requiredEnvVars = ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  console.error('❌ Missing required environment variables:');
  missingVars.forEach(varName => {
    console.error(`   - ${varName}`);
  });
  console.error('\n💡 Please check your .env file!\n');
  process.exit(1);
}

// ============================================================
// LOG CONNECTION DETAILS (for debugging)
// ============================================================
console.log('\n🔧 Database Configuration:');
console.log(`   Host: ${process.env.DB_HOST}`);
console.log(`   Port: ${process.env.DB_PORT}`);
console.log(`   User: ${process.env.DB_USER}`);
console.log(`   Database: ${process.env.DB_NAME}`);
console.log(`   Password: ${'*'.repeat(process.env.DB_PASSWORD?.length || 0)}`);
console.log('');

// ============================================================
// CREATE SEQUELIZE INSTANCE
// ============================================================
const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT),
    dialect: "mssql",
    dialectOptions: {
      options: {
        encrypt: true,  // ✅ REQUIRED for Azure
        trustServerCertificate: false,  // ✅ Azure has valid certificate
        connectTimeout: 30000,  // ✅ 30 second timeout
        requestTimeout: 30000,
      },
    },
    logging: false,  // Set to console.log to see SQL queries
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    },
  }
);

// ============================================================
// TEST CONNECTION FUNCTION (optional - can be called manually)
// ============================================================
sequelize.testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connection successful!');
    return true;
  } catch (error) {
    console.error('❌ Database connection failed!');
    console.error('\n🔍 Error Details:');
    console.error(`   Message: ${error.message}`);
    
    // Specific error messages
    if (error.message.includes('getaddrinfo')) {
      console.error('\n💡 Possible Issues:');
      console.error('   - Check DB_HOST in .env file');
      console.error('   - Server name might be incorrect');
      console.error(`   - Expected format: server-name.database.windows.net`);
    } else if (error.message.includes('Login failed')) {
      console.error('\n💡 Possible Issues:');
      console.error('   - Check DB_USER in .env file');
      console.error('   - Check DB_PASSWORD in .env file');
      console.error('   - Make sure SQL authentication is enabled on Azure');
    } else if (error.message.includes('timeout')) {
      console.error('\n💡 Possible Issues:');
      console.error('   - Check firewall settings on Azure SQL Server');
      console.error('   - Make sure your IP is whitelisted');
      console.error('   - Check if public access is enabled');
    } else if (error.message.includes('Cannot open database')) {
      console.error('\n💡 Possible Issues:');
      console.error('   - Check DB_NAME in .env file');
      console.error('   - Database might not exist');
      console.error('   - Database name is case-sensitive');
    }
    
    console.error('\n📋 Full Error:');
    console.error(error);
    console.error('');
    
    return false;
  }
};

module.exports = sequelize;