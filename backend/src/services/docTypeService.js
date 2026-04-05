const db = require('../config/database');

async function findAll() {
  let conn;
  try {
    conn = await db.getConnection();
    const result = await conn.execute(
      `SELECT ID, NAME, INPUT_PATH, OUTPUT_PATH, SUFFIX, CREATED_AT
       FROM SIGNIFY_DOC_TYPE
       ORDER BY NAME`,
      {},
      { outFormat: db.oracledb.OUT_FORMAT_OBJECT }
    );
    return result.rows;
  } finally {
    if (conn) await conn.close();
  }
}

async function findById(id) {
  let conn;
  try {
    conn = await db.getConnection();
    const result = await conn.execute(
      `SELECT ID, NAME, INPUT_PATH, OUTPUT_PATH, SUFFIX, CREATED_AT
       FROM SIGNIFY_DOC_TYPE
       WHERE ID = :id`,
      { id },
      { outFormat: db.oracledb.OUT_FORMAT_OBJECT }
    );
    return result.rows[0] || null;
  } finally {
    if (conn) await conn.close();
  }
}

async function create({ name, inputPath, outputPath, suffix }) {
  let conn;
  try {
    conn = await db.getConnection();
    const result = await conn.execute(
      `INSERT INTO SIGNIFY_DOC_TYPE (NAME, INPUT_PATH, OUTPUT_PATH, SUFFIX)
       VALUES (:p_name, :p_input_path, :p_output_path, :p_suffix)
       RETURNING ID, NAME, INPUT_PATH, OUTPUT_PATH, SUFFIX, CREATED_AT
       INTO :r_id, :r_name, :r_input_path, :r_output_path, :r_suffix, :r_created_at`,
      {
        p_name: name,
        p_input_path: inputPath,
        p_output_path: outputPath,
        p_suffix: suffix,
        r_id: { dir: db.oracledb.BIND_OUT, type: db.oracledb.NUMBER },
        r_name: { dir: db.oracledb.BIND_OUT, type: db.oracledb.STRING, maxSize: 100 },
        r_input_path: { dir: db.oracledb.BIND_OUT, type: db.oracledb.STRING, maxSize: 500 },
        r_output_path: { dir: db.oracledb.BIND_OUT, type: db.oracledb.STRING, maxSize: 500 },
        r_suffix: { dir: db.oracledb.BIND_OUT, type: db.oracledb.STRING, maxSize: 50 },
        r_created_at: { dir: db.oracledb.BIND_OUT, type: db.oracledb.DATE },
      },
      { autoCommit: true }
    );

    const out = result.outBinds;
    return {
      ID: out.r_id[0],
      NAME: out.r_name[0],
      INPUT_PATH: out.r_input_path[0],
      OUTPUT_PATH: out.r_output_path[0],
      SUFFIX: out.r_suffix[0],
      CREATED_AT: out.r_created_at[0],
    };
  } finally {
    if (conn) await conn.close();
  }
}

async function update(id, { name, inputPath, outputPath, suffix }) {
  let conn;
  try {
    conn = await db.getConnection();

    const setClauses = [];
    const binds = { p_id: id };

    if (name !== undefined) {
      setClauses.push('NAME = :p_name');
      binds.p_name = name;
    }
    if (inputPath !== undefined) {
      setClauses.push('INPUT_PATH = :p_input_path');
      binds.p_input_path = inputPath;
    }
    if (outputPath !== undefined) {
      setClauses.push('OUTPUT_PATH = :p_output_path');
      binds.p_output_path = outputPath;
    }
    if (suffix !== undefined) {
      setClauses.push('SUFFIX = :p_suffix');
      binds.p_suffix = suffix;
    }

    if (setClauses.length === 0) {
      return await findById(id);
    }

    const result = await conn.execute(
      `UPDATE SIGNIFY_DOC_TYPE
       SET ${setClauses.join(', ')}
       WHERE ID = :p_id
       RETURNING ID, NAME, INPUT_PATH, OUTPUT_PATH, SUFFIX, CREATED_AT
       INTO :r_id, :r_name, :r_input_path, :r_output_path, :r_suffix, :r_created_at`,
      {
        ...binds,
        r_id: { dir: db.oracledb.BIND_OUT, type: db.oracledb.NUMBER },
        r_name: { dir: db.oracledb.BIND_OUT, type: db.oracledb.STRING, maxSize: 100 },
        r_input_path: { dir: db.oracledb.BIND_OUT, type: db.oracledb.STRING, maxSize: 500 },
        r_output_path: { dir: db.oracledb.BIND_OUT, type: db.oracledb.STRING, maxSize: 500 },
        r_suffix: { dir: db.oracledb.BIND_OUT, type: db.oracledb.STRING, maxSize: 50 },
        r_created_at: { dir: db.oracledb.BIND_OUT, type: db.oracledb.DATE },
      },
      { autoCommit: true }
    );

    const out = result.outBinds;

    if (out.r_id.length === 0) {
      return null;
    }

    return {
      ID: out.r_id[0],
      NAME: out.r_name[0],
      INPUT_PATH: out.r_input_path[0],
      OUTPUT_PATH: out.r_output_path[0],
      SUFFIX: out.r_suffix[0],
      CREATED_AT: out.r_created_at[0],
    };
  } finally {
    if (conn) await conn.close();
  }
}

async function deleteById(id) {
  let conn;
  try {
    conn = await db.getConnection();
    const result = await conn.execute(
      `DELETE FROM SIGNIFY_DOC_TYPE WHERE ID = :id`,
      { id },
      { autoCommit: true }
    );
    return result.rowsAffected > 0;
  } finally {
    if (conn) await conn.close();
  }
}

module.exports = { findAll, findById, create, update, delete: deleteById };
