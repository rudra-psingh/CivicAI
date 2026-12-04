const express = require('express');
const departmentController = require('../controllers/departmentController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, departmentController.getDepartments);

module.exports = router;
