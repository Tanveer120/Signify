const app = require('./src/app');
const db = require('./src/config/database');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;

async function ensureUploadsDir() {
  const uploadsDir = path.join(__dirname, 'src', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
    console.log(`Created uploads directory: ${uploadsDir}`);
  }
}

async function startServer() {
  try {
    await ensureUploadsDir();
    await db.initialize();

    app.listen(PORT, () => {
      console.log(`Signify backend running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nShutting down gracefully...');
  await db.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\nShutting down gracefully...');
  await db.close();
  process.exit(0);
});

startServer();
