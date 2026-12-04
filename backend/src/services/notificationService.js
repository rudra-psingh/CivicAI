const Notification = require('../models/Notification');
const User = require('../models/User');

async function createNotification({ userId, complaint = null, complaintId = '', title, message, type = 'status_update' }) {
  if (!userId) return null;
  return Notification.create({
    user: userId,
    complaint: complaint?._id || complaint || null,
    complaintId: complaintId || complaint?.complaintId || '',
    title,
    message,
    type,
  });
}

async function notifyAdmins({ complaint, title, message, type = 'system' }) {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  if (!admins.length) return [];
  const docs = admins.map((a) => ({
    user: a._id,
    complaint: complaint._id,
    complaintId: complaint.complaintId,
    title,
    message,
    type,
  }));
  return Notification.insertMany(docs);
}

module.exports = { createNotification, notifyAdmins };
