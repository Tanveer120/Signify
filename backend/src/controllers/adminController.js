const userService = require('../services/userService');
const docTypeService = require('../services/docTypeService');
const { successResponse, errorResponse } = require('../utils/helpers');
const bcrypt = require('bcrypt');

async function createUser(req, res) {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return errorResponse(res, 'Name, email, password, and role are required', 400);
    }

    if (!['admin', 'user'].includes(role)) {
      return errorResponse(res, 'Role must be "admin" or "user"', 400);
    }

    const existing = await userService.findByEmail(email);
    if (existing) {
      return errorResponse(res, 'Email already exists', 409);
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await userService.create({ name, email, password: hashedPassword, role });

    successResponse(res, {
      id: user.ID,
      name: user.NAME,
      email: user.EMAIL,
      role: user.ROLE,
    }, 'User created successfully', 201);
  } catch (err) {
    console.error('Create user error:', err);
    errorResponse(res, 'Failed to create user');
  }
}

async function createDocType(req, res) {
  try {
    const { name, inputPath, outputPath, suffix } = req.body;

    if (!name || !inputPath || !outputPath) {
      return errorResponse(res, 'Name, inputPath, and outputPath are required', 400);
    }

    const docType = await docTypeService.create({
      name,
      inputPath,
      outputPath,
      suffix: suffix || '_signed',
    });

    successResponse(res, docType, 'Document type created successfully', 201);
  } catch (err) {
    if (err.message.includes('unique') || err.message.includes('duplicate')) {
      return errorResponse(res, 'Document type name already exists', 409);
    }
    console.error('Create doc type error:', err);
    errorResponse(res, 'Failed to create document type');
  }
}

async function updateDocType(req, res) {
  try {
    const { id } = req.params;
    const updates = req.body;

    if (!id) {
      return errorResponse(res, 'Document type ID is required', 400);
    }

    const docType = await docTypeService.update(parseInt(id), updates);

    if (!docType) {
      return errorResponse(res, 'Document type not found', 404);
    }

    successResponse(res, docType, 'Document type updated successfully');
  } catch (err) {
    console.error('Update doc type error:', err);
    errorResponse(res, 'Failed to update document type');
  }
}

async function deleteDocType(req, res) {
  try {
    const { id } = req.params;

    if (!id) {
      return errorResponse(res, 'Document type ID is required', 400);
    }

    const deleted = await docTypeService.delete(parseInt(id));

    if (!deleted) {
      return errorResponse(res, 'Document type not found', 404);
    }

    successResponse(res, null, 'Document type deleted successfully');
  } catch (err) {
    console.error('Delete doc type error:', err);
    errorResponse(res, 'Failed to delete document type');
  }
}

async function getUsers(req, res) {
  try {
    const users = await userService.findAll();
    successResponse(res, users, 'Users retrieved successfully');
  } catch (err) {
    console.error('Get users error:', err);
    errorResponse(res, 'Failed to retrieve users');
  }
}

module.exports = {
  createUser,
  getUsers,
  createDocType,
  updateDocType,
  deleteDocType,
};
