const bcrypt = require('bcrypt');
const db = require('../config/database');

async function seedAdmin() {
  try {
    await db.initialize();

    const email = 'admin@signify.com';
    const existing = await db.getConnection().then(async (conn) => {
      try {
        const result = await conn.execute(
          'SELECT ID FROM SIGNIFY_USERS WHERE EMAIL = :email',
          { email },
          { outFormat: db.oracledb.OUT_FORMAT_OBJECT }
        );
        return result.rows[0];
      } finally {
        await conn.close();
      }
    });

    if (existing) {
      console.log('Admin user already exists');
      await db.close();
      return;
    }

    const hashedPassword = await bcrypt.hash('admin123', 10);

    let conn;
    try {
      conn = await db.getConnection();
      await conn.execute(
        `INSERT INTO SIGNIFY_USERS (NAME, EMAIL, PASSWORD, ROLE)
         VALUES ('Admin', :email, :password, 'admin')`,
        { email, password: hashedPassword },
        { autoCommit: true }
      );
      console.log('Admin user created successfully');
      console.log('Email: admin@signify.com');
      console.log('Password: admin123');
    } finally {
      if (conn) await conn.close();
    }

    await db.close();
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

seedAdmin();
