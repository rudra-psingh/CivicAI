const Complaint = require('../models/Complaint');
const Department = require('../models/Department');
const aiService = require('../services/aiService');

exports.getDashboardAnalytics = async (req, res, next) => {
  try {
    const matchFilter = {};
    if (req.user.role === 'citizen') {
      matchFilter.citizen = req.user._id;
    } else if (req.user.role === 'officer') {
      if (req.user.department) {
        matchFilter.assignedDepartment = req.user.department._id || req.user.department;
      } else {
        matchFilter.assignedDepartment = null;
      }
    }

    const complaints = await Complaint.find(matchFilter)
      .populate('assignedDepartment', 'name code slaHours')
      .sort({ createdAt: 1 })
      .lean();

    const total = complaints.length;
    const pendingStatuses = new Set(['Submitted', 'Under Review', 'Assigned']);
    const pending = complaints.filter((c) => pendingStatuses.has(c.status)).length;
    const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
    const resolved = complaints.filter((c) => c.status === 'Resolved').length;
    const rejected = complaints.filter((c) => c.status === 'Rejected').length;
    const highPriority = complaints.filter((c) => c.priority === 'High' && c.status !== 'Resolved').length;
    const duplicateFlags = complaints.filter(
      (c) => c.duplicateStatus === 'flagged' && (c.possibleDuplicates || []).length > 0
    ).length;

    const sampleCount = complaints.filter((c) => c.isSampleData).length;
    const liveCount = total - sampleCount;

    // Category distribution
    const catMap = {};
    const prioMap = { High: 0, Medium: 0, Low: 0 };
    const statusMap = {};
    const monthlyMap = {};
    const resolutionHoursList = [];

    for (const c of complaints) {
      catMap[c.category] = (catMap[c.category] || 0) + 1;
      prioMap[c.priority] = (prioMap[c.priority] || 0) + 1;
      statusMap[c.status] = (statusMap[c.status] || 0) + 1;

      const dt = new Date(c.createdAt);
      const monthKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = dt.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      if (!monthlyMap[monthKey]) {
        monthlyMap[monthKey] = { key: monthKey, month: monthLabel, submitted: 0, resolved: 0, highPriority: 0 };
      }
      monthlyMap[monthKey].submitted += 1;
      if (c.status === 'Resolved') monthlyMap[monthKey].resolved += 1;
      if (c.priority === 'High') monthlyMap[monthKey].highPriority += 1;

      if (c.status === 'Resolved' && c.resolutionDetails?.resolvedAt) {
        const hrs =
          (new Date(c.resolutionDetails.resolvedAt).getTime() - new Date(c.createdAt).getTime()) /
          (1000 * 60 * 60);
        if (hrs >= 0) resolutionHoursList.push(hrs);
      }
    }

    const avgResolutionHours = resolutionHoursList.length
      ? Number((resolutionHoursList.reduce((a, b) => a + b, 0) / resolutionHoursList.length).toFixed(1))
      : 0;

    const categoryDistribution = Object.entries(catMap).map(([name, value]) => ({ name, value }));
    const priorityDistribution = Object.entries(prioMap).map(([name, value]) => ({ name, value }));
    const statusDistribution = Object.entries(statusMap).map(([name, value]) => ({ name, value }));
    const monthlyTrends = Object.values(monthlyMap).sort((a, b) => a.key.localeCompare(b.key));

    // Department performance (Admin view mostly, useful overall)
    const departments = await Department.find().lean();
    const departmentPerformance = departments.map((dept) => {
      const deptComplaints = complaints.filter(
        (c) => String(c.assignedDepartment?._id || c.assignedDepartment) === String(dept._id)
      );
      const deptResolved = deptComplaints.filter((c) => c.status === 'Resolved');
      const deptHrs = deptResolved
        .map((c) =>
          c.resolutionDetails?.resolvedAt
            ? (new Date(c.resolutionDetails.resolvedAt) - new Date(c.createdAt)) / (1000 * 60 * 60)
            : null
        )
        .filter((h) => h !== null && h >= 0);

      return {
        id: dept._id,
        name: dept.name,
        code: dept.code,
        slaHours: dept.slaHours,
        totalAssigned: deptComplaints.length,
        resolved: deptResolved.length,
        inProgress: deptComplaints.filter((c) => c.status === 'In Progress').length,
        pending: deptComplaints.filter((c) => c.status === 'Assigned').length,
        resolutionRate: deptComplaints.length
          ? Math.round((deptResolved.length / deptComplaints.length) * 100)
          : 0,
        avgResolutionHours: deptHrs.length
          ? Number((deptHrs.reduce((a, b) => a + b, 0) / deptHrs.length).toFixed(1))
          : 0,
      };
    });

    const [modelInfo, aiInsights] = await Promise.all([
      aiService.getModelInfo(),
      aiService.getAnalyticsInsights(
        complaints.map((c) => ({
          category: c.category,
          status: c.status,
          area: c.location?.area,
          resolutionHours:
            c.status === 'Resolved' && c.resolutionDetails?.resolvedAt
              ? (new Date(c.resolutionDetails.resolvedAt) - new Date(c.createdAt)) / (1000 * 60 * 60)
              : null,
        }))
      ),
    ]);

    res.json({
      success: true,
      summary: {
        total,
        pending,
        inProgress,
        resolved,
        rejected,
        highPriority,
        duplicateFlags,
        avgResolutionHours,
        sampleCount,
        liveCount,
      },
      categoryDistribution,
      priorityDistribution,
      statusDistribution,
      monthlyTrends,
      departmentPerformance,
      aiModelInfo: modelInfo,
      aiInsights,
    });
  } catch (err) {
    next(err);
  }
};
