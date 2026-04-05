const fs = require('fs');
const path = require('path');

function ensureDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function getSignedFilePath(originalFilename, docType) {
  const parsed = path.parse(originalFilename);
  const suffix = docType.SUFFIX || '_signed';
  const signedFilename = `${parsed.name}${suffix}${parsed.ext}`;
  const signedPath = path.join(docType.OUTPUT_PATH, signedFilename);

  return {
    signedFilename,
    signedPath,
    ready: fs.existsSync(signedPath),
  };
}

function isPathSafe(filePath, baseDir) {
  const resolvedPath = path.resolve(filePath);
  const resolvedBase = path.resolve(baseDir);
  return resolvedPath.startsWith(resolvedBase);
}

function cleanupOldFiles(dirPath, maxAgeMs) {
  if (!fs.existsSync(dirPath)) return 0;

  const now = Date.now();
  let deleted = 0;

  try {
    const files = fs.readdirSync(dirPath);
    for (const file of files) {
      const filePath = path.join(dirPath, file);
      const stat = fs.statSync(filePath);

      if (stat.isFile() && (now - stat.mtimeMs) > maxAgeMs) {
        fs.unlinkSync(filePath);
        deleted++;
      }
    }
  } catch (err) {
    console.error('Error cleaning up old files:', err);
  }

  return deleted;
}

module.exports = {
  ensureDirectory,
  getSignedFilePath,
  isPathSafe,
  cleanupOldFiles,
};
