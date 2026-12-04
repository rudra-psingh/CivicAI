const Department = require('../models/Department');
const User = require('../models/User');
const Complaint = require('../models/Complaint');

exports.getDepartments = async (_req, res, next) => {
  try {
    const departments = await Department.find().sort({ name: 1 }).lean();
    const officers = await User.find({ role: 'officer', isActive: true })
      .select('name email designation department phone')
      .lean();

    const workloadAgg = await Complaint.aggregate([
      { $match: { assignedDepartment: { $ne: null } } },
      {
        $group: {
          _id: '$assignedDepartment',
          total: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
          pending: {
            $sum: {
              $cond: [{ $in: ['$status', ['Submitted', 'Under Review', 'Assigned', 'In Progress']] }, 1, 0],
            },
          },
        },
      },
    ]);

    const workloadMap = {};
    for (const w of workloadAgg) {
      workloadMap[String(w._id)] = w;
    }

    const enriched = departments.map((dept) => {
      const idStr = String(dept._id);
      const stats = workloadMap[idStr] || { total: 0, resolved: 0, pending: 0 };
      return {
        ...dept,
        officers: officers.filter((o) => String(o.department) === idStr),
        stats: {
          total: stats.total,
          resolved: stats.resolved,
          pending: stats.pending,
        },
      };
    });

    res.json({ success: true, departments: enriched });
  } catch (err) {
    next(err);
  }
};
