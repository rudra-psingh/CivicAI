const mongoose = require('mongoose');

const CATEGORIES = [
  'Road Damage',
  'Garbage',
  'Water Leakage',
  'Streetlight',
  'Drainage',
  'Public Infrastructure',
];

const PRIORITIES = ['High', 'Medium', 'Low'];

const STATUSES = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
];

const duplicateMatchSchema = new mongoose.Schema(
  {
    complaint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
    },
    complaintId: String,
    title: String,
    status: String,
    similarityScore: Number,
    textSimilarity: Number,
    distanceMeters: Number,
    reason: String,
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    citizen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Complaint title is required'],
      trim: true,
      minlength: 4,
      maxlength: 200,
    },
    description: {
      type: String,
      required: [true, 'Complaint description is required'],
      trim: true,
      minlength: 10,
      maxlength: 3000,
    },
    imageUrl: {
      type: String,
      default: '',
    },
    category: {
      type: String,
      enum: CATEGORIES,
      required: true,
      index: true,
    },
    priority: {
      type: String,
      enum: PRIORITIES,
      default: 'Medium',
      index: true,
    },
    location: {
      address: { type: String, required: true, trim: true },
      area: { type: String, default: 'Central Ward', trim: true },
      latitude: { type: Number, required: true, min: -90, max: 90 },
      longitude: { type: Number, required: true, min: -180, max: 180 },
    },
    assignedDepartment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
      index: true,
    },
    assignedOfficer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'Submitted',
      index: true,
    },
    aiMetadata: {
      predictedCategory: String,
      confidence: { type: Number, default: 0 },
      categoryProbabilities: { type: mongoose.Schema.Types.Mixed, default: {} },
      predictedPriority: String,
      priorityScore: { type: Number, default: 50 },
      priorityReasons: { type: [String], default: [] },
      recommendedDepartment: { type: mongoose.Schema.Types.Mixed, default: {} },
      keywords: { type: [String], default: [] },
      imageAnalysis: { type: mongoose.Schema.Types.Mixed, default: {} },
      modelVersion: { type: String, default: 'unknown' },
      reviewedByAdmin: { type: Boolean, default: false },
      adminOverrideReason: { type: String, default: '' },
    },
    possibleDuplicates: {
      type: [duplicateMatchSchema],
      default: [],
    },
    duplicateStatus: {
      type: String,
      enum: ['none', 'flagged', 'confirmed_duplicate', 'dismissed'],
      default: 'none',
    },
    resolutionDetails: {
      remarks: { type: String, default: '' },
      resolvedAt: { type: Date, default: null },
      resolvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      proofImageUrl: { type: String, default: '' },
    },
    isSampleData: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

complaintSchema.statics.CATEGORIES = CATEGORIES;
complaintSchema.statics.PRIORITIES = PRIORITIES;
complaintSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model('Complaint', complaintSchema);
