const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const docTypeService = require('../services/docTypeService');
const fileService = require('../services/fileService');
const { successResponse, errorResponse } = require('../utils/helpers');

const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE) || 10485760;

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    const isPdf = file.mimetype === 'application/pdf' ||
                  file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      return cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Only PDF files are allowed'));
    }
    cb(null, true);
  },
});

// Wrap multer in a promise to avoid callback/async mixing
function runMulterUpload(req, res) {
  return new Promise((resolve, reject) => {
    upload.array('files', 10)(req, res, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

async function handleUpload(req, res) {
  try {
    await runMulterUpload(req, res);
  } catch (err) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return errorResponse(res, `File size exceeds maximum limit of ${MAX_FILE_SIZE / 1048576}MB`, 400);
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return errorResponse(res, err.message, 400);
    }
    return errorResponse(res, err.message || 'File upload error', 400);
  }

  try {
    const { typeId } = req.body;

    if (!typeId) {
      return errorResponse(res, 'Document type ID is required', 400);
    }

    if (!req.files || req.files.length === 0) {
      return errorResponse(res, 'No files uploaded', 400);
    }

    const docType = await docTypeService.findById(parseInt(typeId));

    if (!docType) {
      return errorResponse(res, 'Invalid document type', 404);
    }

    // Ensure input directory exists
    fileService.ensureDirectory(docType.INPUT_PATH);

    const uploaded = [];

    for (const file of req.files) {
      const timestamp = Date.now();
      const uniqueId = uuidv4().slice(0, 8);
      const originalName = path.parse(file.originalname).name;
      const filename = `${timestamp}-${uniqueId}-${originalName}.pdf`;
      const filePath = path.join(docType.INPUT_PATH, filename);

      fs.writeFileSync(filePath, file.buffer);

      uploaded.push({
        filename,
        originalName: file.originalname,
        size: file.size,
      });
    }

    successResponse(res, {
      uploaded,
      typeId: docType.ID,
      typeName: docType.NAME,
    }, `${uploaded.length} file(s) uploaded successfully`, 201);
  } catch (err) {
    console.error('Upload error:', err);
    errorResponse(res, 'Failed to upload files');
  }
}

async function checkStatus(req, res) {
  try {
    const { filename, typeId } = req.query;

    if (!filename || !typeId) {
      return errorResponse(res, 'Filename and typeId are required', 400);
    }

    const docType = await docTypeService.findById(parseInt(typeId));

    if (!docType) {
      return errorResponse(res, 'Invalid document type', 404);
    }

    const { ready, signedFilename, signedPath } = fileService.getSignedFilePath(filename, docType);

    successResponse(res, {
      filename,
      signedFilename,
      ready,
    });
  } catch (err) {
    console.error('Status check error:', err);
    errorResponse(res, 'Failed to check status');
  }
}

async function download(req, res) {
  try {
    const { filename, typeId } = req.query;

    if (!filename || !typeId) {
      return errorResponse(res, 'Filename and typeId are required', 400);
    }

    const docType = await docTypeService.findById(parseInt(typeId));

    if (!docType) {
      return errorResponse(res, 'Invalid document type', 404);
    }

    const { signedFilename, signedPath } = fileService.getSignedFilePath(filename, docType);

    // Prevent path traversal
    if (!fileService.isPathSafe(signedPath, docType.OUTPUT_PATH)) {
      return errorResponse(res, 'Invalid file path', 403);
    }

    if (!fs.existsSync(signedPath)) {
      return errorResponse(res, 'Signed file not found. Please wait for processing.', 404);
    }

    res.download(signedPath, signedFilename);
  } catch (err) {
    console.error('Download error:', err);
    errorResponse(res, 'Failed to download file');
  }
}

module.exports = {
  upload: handleUpload,
  checkStatus,
  download,
};
