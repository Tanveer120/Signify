const docTypeService = require('../services/docTypeService');
const { successResponse, errorResponse } = require('../utils/helpers');

async function getAll(req, res) {
  try {
    const docTypes = await docTypeService.findAll();
    successResponse(res, docTypes);
  } catch (err) {
    console.error('Get doc types error:', err);
    errorResponse(res, 'Failed to fetch document types');
  }
}

module.exports = { getAll };
