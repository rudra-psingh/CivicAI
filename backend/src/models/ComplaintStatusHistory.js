const mongoose = require('mongoose');

const complaintStatusHistorySchema = new mongoose.Schema(
  {
    complaint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Rejected'],
      required: true,
    },
    remarks: {
      type: String,
      default: '',
      trim: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedByName: {
      type: String,
      default: '',
    },
    updatedByRole: {
      type: String,
      enum: ['citizen', 'admin', 'officer', 'system'],
      default: 'system',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false }
);

module.exports = mongoose.model('ComplaintStatusHistory', complaintStatusHistorySchema);
