const Complaint = require('../models/Complaint');

async function generateComplaintId() {
  const year = new Date().getFullYear();
  const prefix = `CIV-${year}-`;
  const latest = await Complaint.findOne({ complaintId: { $regex: `^${prefix}` } })
    .sort({ complaintId: -1 })
    .select('complaintId')
    .lean();

  let nextNum = 1001;
  if (latest && latest.complaintId) {
    const parts = latest.complaintId.split('-');
    const parsed = parseInt(parts[2], 10);
    if (!Number.isNaN(parsed)) {
      nextNum = parsed + 1;
    }
  }
  return `${prefix}${nextNum}`;
}

module.exports = { generateComplaintId };
