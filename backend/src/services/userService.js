const db = require('../config/database');

async function findByEmail(email) {
  let conn;
  try {
    conn = await db.getConnection();
    const result = await conn.execute(
      `SELECT ID, NAME, EMAIL, PASSWORD, ROLE, CREATED_AT
       FROM SIGNIFY_USERS
       WHERE EMAIL = :email`,
      { email },
      { outFormat: db.oracledb.OUT_FORMAT_OBJECT }
    );
    return result.rows[0] || null;
  } finally {
    if (conn) await conn.close();
  }
}

async function findById(id) {
  let conn;
  try {
    conn = await db.getConnection();
    const result = await conn.execute(
      `SELECT ID, NAME, EMAIL, ROLE, CREATED_AT
       FROM SIGNIFY_USERS
       WHERE ID = :id`,
      { id },
      { outFormat: db.oracledb.OUT_FORMAT_OBJECT }
    );
    return result.rows[0] || null;
  } finally {
    if (conn) await conn.close();
  }
}

async function create({ name, email, password, role }) {
  let conn;
  try {
    conn = await db.getConnection();
    const result = await conn.execute(
      `INSERT INTO SIGNIFY_USERS (NAME, EMAIL, PASSWORD, ROLE)
       VALUES (:p_name, :p_email, :p_password, :p_role)
       RETURNING ID, NAME, EMAIL, ROLE, CREATED_AT
       INTO :r_id, :r_name, :r_email, :r_role, :r_created_at`,
      {
        p_name: name,
        p_email: email,
        p_password: password,
        p_role: role,
        r_id: { dir: db.oracledb.BIND_OUT, type: db.oracledb.NUMBER },
        r_name: { dir: db.oracledb.BIND_OUT, type: db.oracledb.STRING, maxSize: 100 },
        r_email: { dir: db.oracledb.BIND_OUT, type: db.oracledb.STRING, maxSize: 150 },
        r_role: { dir: db.oracledb.BIND_OUT, type: db.oracledb.STRING, maxSize: 20 },
        r_created_at: { dir: db.oracledb.BIND_OUT, type: db.oracledb.DATE },
      },
      { autoCommit: true }
    );

    const out = result.outBinds;
    return {
      ID: out.r_id[0],
      NAME: out.r_name[0],
      EMAIL: out.r_email[0],
      ROLE: out.r_role[0],
      CREATED_AT: out.r_created_at[0],
    };
  } finally {
    if (conn) await conn.close();
  }
}

async function findAll() {
  let conn;
  try {
    conn = await db.getConnection();
    const result = await conn.execute(
      `SELECT ID, NAME, EMAIL, ROLE, CREATED_AT
       FROM SIGNIFY_USERS
       ORDER BY NAME`,
      {},
      { outFormat: db.oracledb.OUT_FORMAT_OBJECT }
    );
    return result.rows;
  } finally {
    if (conn) await conn.close();
  }
}

module.exports = { findByEmail, findById, create, findAll };
