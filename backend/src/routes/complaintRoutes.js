const express = require('express');
const { body } = require('express-validator');
const complaintController = require('../controllers/complaintController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

// Public non-sensitive map markers for landing page preview
router.get('/public-map', complaintController.getPublicMapComplaints);

// AI live preview before submission
router.post('/preview-ai', protect, upload.single('image'), complaintController.previewAI);

// Admin duplicate alerts list
router.get('/duplicates/alerts', protect, authorize('admin'), complaintController.getDuplicateAlerts);

// Submit new complaint (citizen or admin testing)
router.post(
  '/',
  protect,
  authorize('citizen', 'admin'),
  upload.single('image'),
  [
    body('title').trim().isLength({ min: 4, max: 200 }).withMessage('Title must be between 4 and 200 characters.'),
    body('description')
      .trim()
      .isLength({ min: 10, max: 3000 })
      .withMessage('Description must be at least 10 characters.'),
    body('address').trim().notEmpty().withMessage('Location address is required.'),
    body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required.'),
    body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required.'),
  ],
  complaintController.createComplaint
);

// List complaints (role-scoped in controller)
router.get('/', protect, complaintController.getComplaints);

// Get single complaint details + status history (role-scoped in controller)
router.get('/:id', protect, complaintController.getComplaintById);

// Admin assigns complaint to department & optional officer
router.patch('/:id/assign', protect, authorize('admin'), complaintController.assignComplaint);

// Admin or Department Officer updates status + optional proof of resolution upload
router.patch(
  '/:id/status',
  protect,
  authorize('admin', 'officer'),
  upload.single('proofImage'),
  complaintController.updateComplaintStatus
);

// Admin reviews/overrides AI prediction
router.patch('/:id/ai-review', protect, authorize('admin'), complaintController.reviewAIPrediction);

// Admin resolves or dismisses duplicate flag
router.patch('/:id/duplicate', protect, authorize('admin'), complaintController.resolveDuplicateFlag);

module.exports = router;
