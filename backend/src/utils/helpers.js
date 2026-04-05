function successResponse(res, data, message = 'Success', statusCode = 200) {
  res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

function errorResponse(res, message = 'Internal server error', statusCode = 500, errors = null) {
  const response = {
    success: false,
    message,
  };
  if (errors) {
    response.errors = errors;
  }
  res.status(statusCode).json(response);
}

function isPDF(file) {
  return file.mimetype === 'application/pdf' ||
         file.originalname.toLowerCase().endsWith('.pdf');
}

function sanitizeFilename(filename) {
  return filename.replace(/[^a-zA-Z0-9._-]/g, '_');
}

module.exports = {
  successResponse,
  errorResponse,
  isPDF,
  sanitizeFilename,
};
