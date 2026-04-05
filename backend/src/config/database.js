require('dotenv').config();
const oracledb = require('oracledb');

let pool;

async function initialize() {
  try {
    pool = await oracledb.createPool({
      user: process.env.ORACLE_USER,
      password: process.env.ORACLE_PASSWORD,
      connectString: process.env.ORACLE_CONNECT_STRING,
      poolMin: 2,
      poolMax: 10,
      poolIncrement: 1,
      poolTimeout: 60,
    });
    console.log('Oracle connection pool started');
  } catch (err) {
    console.error('Oracle pool initialization error:', err);
    throw err;
  }
}

async function close() {
  try {
    if (pool) {
      await pool.close(10);
      console.log('Oracle connection pool closed');
    }
  } catch (err) {
    console.error('Error closing Oracle pool:', err);
  }
}

async function getConnection() {
  if (!pool) {
    throw new Error('Database pool not initialized');
  }
  return await pool.getConnection();
}

module.exports = { initialize, close, getConnection, oracledb };
