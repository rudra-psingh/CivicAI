const fs = require('fs');
const path = require('path');
const { validationResult } = require('express-validator');

const Complaint = require('../models/Complaint');
const ComplaintStatusHistory = require('../models/ComplaintStatusHistory');
const Department = require('../models/Department');
const User = require('../models/User');
const aiService = require('../services/aiService');
const { createNotification, notifyAdmins } = require('../services/notificationService');
const { generateComplaintId } = require('../utils/complaintIdGenerator');

function safeUnlink(filePath) {
  if (filePath && fs.existsSync(filePath)) {
    fs.unlink(filePath, () => {});
  }
}

exports.previewAI = async (req, res, next) => {
  try {
    const title = (req.body.title || '').trim();
    const description = (req.body.description || '').trim();
    const latitude = req.body.latitude !== undefined && req.body.latitude !== '' ? Number(req.body.latitude) : null;
    const longitude = req.body.longitude !== undefined && req.body.longitude !== '' ? Number(req.body.longitude) : null;

    if (title.length < 3 || description.length < 5) {
      safeUnlink(req.file?.path);
      return res.status(400).json({
        success: false,
        message: 'Please provide a title (min 3 chars) and description (min 5 chars) for AI preview.',
      });
    }

    const aiResult = await aiService.analyzeComplaint({
      title,
      description,
      imagePath: req.file?.path || null,
    });

    // Clean up temporary preview file if uploaded just for preview
    safeUnlink(req.file?.path);

    const activeComplaints = await Complaint.find({ status: { $ne: 'Rejected' } })
      .select('complaintId title description category status location')
      .limit(150)
      .lean();

    const formattedExisting = activeComplaints.map((c) => ({
      id: String(c._id),
      complaintId: c.complaintId,
      title: c.title,
      description: c.description,
      category: c.category,
      status: c.status,
      latitude: c.location?.latitude,
      longitude: c.location?.longitude,
    }));

    const dupResult = await aiService.detectDuplicates({
      title,
      description,
      category: aiResult.predictedCategory,
      latitude,
      longitude,
      existingComplaints: formattedExisting,
    });

    res.json({
      success: true,
      prediction: aiResult,
      duplicates: dupResult.duplicates || [],
    });
  } catch (err) {
    safeUnlink(req.file?.path);
    next(err);
  }
};

exports.createComplaint = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      safeUnlink(req.file?.path);
      return res.status(400).json({ success: false, message: errors.array()[0].msg, errors: errors.array() });
    }

    const { title, description, address, area = 'Central Ward', latitude, longitude } = req.body;
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      safeUnlink(req.file?.path);
      return res.status(400).json({ success: false, message: 'Valid latitude and longitude coordinates are required.' });
    }

    const imagePath = req.file ? req.file.path : null;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : '';

    // 1. Run AI classification & priority scoring
    const aiResult = await aiService.analyzeComplaint({
      title,
      description,
      imagePath,
    });

    // 2. Run AI duplicate detection against active complaints
    const activeComplaints = await Complaint.find({ status: { $ne: 'Rejected' } })
      .select('complaintId title description category status location')
      .limit(200)
      .lean();

    const dupCheck = await aiService.detectDuplicates({
      title,
      description,
      category: aiResult.predictedCategory,
      latitude: lat,
      longitude: lng,
      existingComplaints: activeComplaints.map((c) => ({
        id: String(c._id),
        complaintId: c.complaintId,
        title: c.title,
        description: c.description,
        category: c.category,
        status: c.status,
        latitude: c.location?.latitude,
        longitude: c.location?.longitude,
      })),
    });

    const possibleDuplicates = (dupCheck.duplicates || []).map((d) => ({
      complaint: d.id,
      complaintId: d.complaintId,
      title: d.title,
      status: d.status,
      similarityScore: d.similarityScore,
      textSimilarity: d.textSimilarity,
      distanceMeters: d.distanceMeters,
      reason: d.reason,
    }));

    // Find matching recommended department document for metadata reference
    const recCode = aiResult.recommendedDepartment?.code;
    const recDept = recCode ? await Department.findOne({ code: recCode }).lean() : null;

    const complaintCode = await generateComplaintId();

    const complaint = await Complaint.create({
      complaintId: complaintCode,
      citizen: req.user._id,
      title: title.trim(),
      description: description.trim(),
      imageUrl,
      category: aiResult.predictedCategory,
      priority: aiResult.predictedPriority,
      location: {
        address: address.trim(),
        area: area.trim() || 'Central Ward',
        latitude: lat,
        longitude: lng,
      },
      status: 'Submitted',
      aiMetadata: {
        predictedCategory: aiResult.predictedCategory,
        confidence: aiResult.confidence,
        categoryProbabilities: aiResult.categoryProbabilities,
        predictedPriority: aiResult.predictedPriority,
        priorityScore: aiResult.priorityScore,
        priorityReasons: aiResult.priorityReasons,
        recommendedDepartment: recDept
          ? { _id: recDept._id, name: recDept.name, code: recDept.code, slaHours: recDept.slaHours }
          : aiResult.recommendedDepartment,
        keywords: aiResult.keywords || [],
        imageAnalysis: aiResult.imageAnalysis || {},
        modelVersion: aiResult.modelVersion || 'unknown',
        reviewedByAdmin: false,
      },
      possibleDuplicates,
      duplicateStatus: possibleDuplicates.length > 0 ? 'flagged' : 'none',
      isSampleData: false,
    });

    await ComplaintStatusHistory.create({
      complaint: complaint._id,
      status: 'Submitted',
      remarks: `Complaint submitted by citizen. AI classified as ${complaint.category} (${Math.round(
        (aiResult.confidence || 0) * 100
      )}% confidence) with ${complaint.priority} priority.`,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role,
    });

    await createNotification({
      userId: req.user._id,
      complaint,
      title: `Complaint ${complaint.complaintId} Submitted`,
      message: `Your issue "${complaint.title}" was classified under ${complaint.category} (${complaint.priority} priority) and queued for review.`,
      type: 'status_update',
    });

    await notifyAdmins({
      complaint,
      title:
        possibleDuplicates.length > 0
          ? `New Complaint ${complaint.complaintId} (Possible Duplicate)`
          : `New ${complaint.priority}-Priority Complaint ${complaint.complaintId}`,
      message:
        possibleDuplicates.length > 0
          ? `${complaint.category} issue submitted near ${complaint.location.area}. AI flagged ${possibleDuplicates.length} potential duplicate(s).`
          : `${complaint.category} issue reported at ${complaint.location.address}.`,
      type: possibleDuplicates.length > 0 ? 'duplicate_alert' : 'system',
    });

    const populated = await Complaint.findById(complaint._id)
      .populate('citizen', 'name email phone')
      .populate('assignedDepartment', 'name code slaHours')
      .populate('assignedOfficer', 'name email designation');

    res.status(201).json({
      success: true,
      message: 'Complaint submitted and analyzed successfully.',
      complaint: populated,
    });
  } catch (err) {
    safeUnlink(req.file?.path);
    next(err);
  }
};

exports.getPublicMapComplaints = async (_req, res, next) => {
  try {
    const items = await Complaint.find()
      .select('complaintId title category priority status location isSampleData createdAt')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    res.json({ success: true, complaints: items });
  } catch (err) {
    next(err);
  }
};

exports.getComplaints = async (req, res, next) => {
  try {
    const {
      category,
      priority,
      status,
      search,
      area,
      hasDuplicates,
      isSampleData,
      page = 1,
      limit = 50,
    } = req.query;

    const query = {};

    // Strict Role-Based Access Control scoping
    if (req.user.role === 'citizen') {
      query.citizen = req.user._id;
    } else if (req.user.role === 'officer') {
      if (!req.user.department) {
        return res.json({ success: true, total: 0, page: 1, complaints: [] });
      }
      query.assignedDepartment = req.user.department._id || req.user.department;
    }

    if (category && category !== 'All') query.category = category;
    if (priority && priority !== 'All') query.priority = priority;
    if (status && status !== 'All') query.status = status;
    if (area && area !== 'All') query['location.area'] = new RegExp(area, 'i');
    if (isSampleData === 'true') query.isSampleData = true;
    if (isSampleData === 'false') query.isSampleData = false;
    if (hasDuplicates === 'true') {
      query['possibleDuplicates.0'] = { $exists: true };
      query.duplicateStatus = 'flagged';
    }

    if (search && search.trim()) {
      const rx = new RegExp(search.trim(), 'i');
      query.$or = [
        { complaintId: rx },
        { title: rx },
        { description: rx },
        { 'location.address': rx },
        { 'location.area': rx },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));

    const [complaints, total] = await Promise.all([
      Complaint.find(query)
        .populate('citizen', 'name email phone')
        .populate('assignedDepartment', 'name code slaHours')
        .populate('assignedOfficer', 'name email designation')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Complaint.countDocuments(query),
    ]);

    res.json({
      success: true,
      total,
      page: pageNum,
      complaints,
    });
  } catch (err) {
    next(err);
  }
};

exports.getComplaintById = async (req, res, next) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('citizen', 'name email phone address')
      .populate('assignedDepartment', 'name code slaHours contactEmail headOfficerName')
      .populate('assignedOfficer', 'name email designation phone')
      .populate('resolutionDetails.resolvedBy', 'name role designation');

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    // Security check: citizen can only access own complaints; officer only assigned dept's
    if (req.user.role === 'citizen' && String(complaint.citizen._id) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Access denied to another citizen’s complaint.' });
    }
    if (req.user.role === 'officer') {
      const officerDeptId = String(req.user.department?._id || req.user.department || '');
      const complaintDeptId = String(complaint.assignedDepartment?._id || '');
      if (!officerDeptId || officerDeptId !== complaintDeptId) {
        return res.status(403).json({ success: false, message: 'Access denied. Complaint belongs to another department.' });
      }
    }

    const history = await ComplaintStatusHistory.find({ complaint: complaint._id })
      .sort({ timestamp: 1 })
      .lean();

    res.json({
      success: true,
      complaint,
      history,
    });
  } catch (err) {
    next(err);
  }
};

exports.assignComplaint = async (req, res, next) => {
  try {
    const { departmentId, officerId, remarks = '' } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const department = await Department.findById(departmentId);
    if (!department) {
      return res.status(404).json({ success: false, message: 'Target department not found.' });
    }

    let officer = null;
    if (officerId) {
      officer = await User.findOne({ _id: officerId, role: 'officer' });
      if (!officer) {
        return res.status(404).json({ success: false, message: 'Selected department officer not found.' });
      }
    } else {
      // Auto-pick primary active officer in that department if available
      officer = await User.findOne({ department: department._id, role: 'officer', isActive: true });
    }

    complaint.assignedDepartment = department._id;
    complaint.assignedOfficer = officer ? officer._id : null;
    if (['Submitted', 'Under Review'].includes(complaint.status)) {
      complaint.status = 'Assigned';
    }
    await complaint.save();

    const remarkText =
      remarks.trim() ||
      `Assigned to ${department.name}${officer ? ` (Officer: ${officer.name})` : ''}.`;

    await ComplaintStatusHistory.create({
      complaint: complaint._id,
      status: complaint.status,
      remarks: remarkText,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role,
    });

    await createNotification({
      userId: complaint.citizen,
      complaint,
      title: `Complaint ${complaint.complaintId} Assigned`,
      message: `Your complaint has been assigned to ${department.name}.`,
      type: 'assignment',
    });

    if (officer) {
      await createNotification({
        userId: officer._id,
        complaint,
        title: `New Assignment: ${complaint.complaintId}`,
        message: `${complaint.priority} priority ${complaint.category} issue assigned to your department.`,
        type: 'assignment',
      });
    }

    const updated = await Complaint.findById(complaint._id)
      .populate('citizen', 'name email phone')
      .populate('assignedDepartment', 'name code slaHours')
      .populate('assignedOfficer', 'name email designation');

    res.json({
      success: true,
      message: 'Complaint assigned successfully.',
      complaint: updated,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateComplaintStatus = async (req, res, next) => {
  try {
    const { status, remarks = '' } = req.body;
    const allowedStatuses = Complaint.STATUSES;
    if (!allowedStatuses.includes(status)) {
      safeUnlink(req.file?.path);
      return res.status(400).json({ success: false, message: `Invalid status value: ${status}` });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      safeUnlink(req.file?.path);
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    // Officer department enforcement
    if (req.user.role === 'officer') {
      const officerDeptId = String(req.user.department?._id || req.user.department || '');
      const complaintDeptId = String(complaint.assignedDepartment || '');
      if (!officerDeptId || officerDeptId !== complaintDeptId) {
        safeUnlink(req.file?.path);
        return res.status(403).json({
          success: false,
          message: 'Department officers can only update complaints assigned to their department.',
        });
      }
      if (['Submitted', 'Under Review'].includes(status)) {
        safeUnlink(req.file?.path);
        return res.status(400).json({
          success: false,
          message: 'Department officers can update status to Assigned, In Progress, Resolved, or Rejected.',
        });
      }
    }

    complaint.status = status;

    if (status === 'Resolved') {
      complaint.resolutionDetails = {
        remarks: remarks.trim() || 'Issue verified and resolved on site by field team.',
        resolvedAt: new Date(),
        resolvedBy: req.user._id,
        proofImageUrl: req.file ? `/uploads/${req.file.filename}` : complaint.resolutionDetails?.proofImageUrl || '',
      };
    } else if (req.file) {
      complaint.resolutionDetails = {
        ...(complaint.resolutionDetails || {}),
        proofImageUrl: `/uploads/${req.file.filename}`,
      };
    }

    await complaint.save();

    await ComplaintStatusHistory.create({
      complaint: complaint._id,
      status,
      remarks: remarks.trim() || `Status updated to ${status}.`,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role,
    });

    await createNotification({
      userId: complaint.citizen,
      complaint,
      title: `Complaint ${complaint.complaintId} is now ${status}`,
      message: remarks.trim() || `Status changed to ${status} by ${req.user.name}.`,
      type: status === 'Resolved' ? 'resolution' : 'status_update',
    });

    const updated = await Complaint.findById(complaint._id)
      .populate('citizen', 'name email phone')
      .populate('assignedDepartment', 'name code slaHours')
      .populate('assignedOfficer', 'name email designation')
      .populate('resolutionDetails.resolvedBy', 'name role designation');

    const history = await ComplaintStatusHistory.find({ complaint: complaint._id })
      .sort({ timestamp: 1 })
      .lean();

    res.json({
      success: true,
      message: `Complaint status updated to ${status}.`,
      complaint: updated,
      history,
    });
  } catch (err) {
    safeUnlink(req.file?.path);
    next(err);
  }
};

exports.reviewAIPrediction = async (req, res, next) => {
  try {
    const { category, priority, reason = '' } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const changes = [];
    if (category && Complaint.CATEGORIES.includes(category) && category !== complaint.category) {
      changes.push(`Category changed from ${complaint.category} to ${category}`);
      complaint.category = category;
    }
    if (priority && Complaint.PRIORITIES.includes(priority) && priority !== complaint.priority) {
      changes.push(`Priority changed from ${complaint.priority} to ${priority}`);
      complaint.priority = priority;
    }

    complaint.aiMetadata = {
      ...(complaint.aiMetadata || {}),
      reviewedByAdmin: true,
      adminOverrideReason: reason.trim() || (changes.length ? changes.join('; ') : 'AI prediction verified by Admin'),
    };
    complaint.markModified('aiMetadata');

    if (complaint.status === 'Submitted') {
      complaint.status = 'Under Review';
    }
    await complaint.save();

    await ComplaintStatusHistory.create({
      complaint: complaint._id,
      status: complaint.status,
      remarks:
        changes.length > 0
          ? `Admin reviewed AI classification: ${changes.join(', ')}. ${reason}`.trim()
          : `Admin verified AI classification (${complaint.category}, ${complaint.priority} priority).`,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role,
    });

    const updated = await Complaint.findById(complaint._id)
      .populate('citizen', 'name email phone')
      .populate('assignedDepartment', 'name code slaHours')
      .populate('assignedOfficer', 'name email designation');

    res.json({
      success: true,
      message: 'AI prediction review saved.',
      complaint: updated,
    });
  } catch (err) {
    next(err);
  }
};

exports.getDuplicateAlerts = async (_req, res, next) => {
  try {
    const flagged = await Complaint.find({
      'possibleDuplicates.0': { $exists: true },
      duplicateStatus: { $in: ['flagged', 'confirmed_duplicate'] },
    })
      .populate('citizen', 'name email')
      .populate('assignedDepartment', 'name code')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, alerts: flagged });
  } catch (err) {
    next(err);
  }
};

exports.resolveDuplicateFlag = async (req, res, next) => {
  try {
    const { action, referenceComplaintId = '' } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (action === 'confirm_duplicate') {
      complaint.duplicateStatus = 'confirmed_duplicate';
      complaint.status = 'Rejected';
      await complaint.save();

      const msg = `Marked as duplicate of ${referenceComplaintId || 'an existing active complaint'} and closed.`;
      await ComplaintStatusHistory.create({
        complaint: complaint._id,
        status: 'Rejected',
        remarks: msg,
        updatedBy: req.user._id,
        updatedByName: req.user.name,
        updatedByRole: req.user.role,
      });

      await createNotification({
        userId: complaint.citizen,
        complaint,
        title: `Complaint ${complaint.complaintId} Marked Duplicate`,
        message: msg,
        type: 'duplicate_alert',
      });
    } else {
      complaint.duplicateStatus = 'dismissed';
      await complaint.save();

      await ComplaintStatusHistory.create({
        complaint: complaint._id,
        status: complaint.status,
        remarks: 'AI duplicate alert reviewed and dismissed by administrator; treated as distinct issue.',
        updatedBy: req.user._id,
        updatedByName: req.user.name,
        updatedByRole: req.user.role,
      });
    }

    res.json({
      success: true,
      message: action === 'confirm_duplicate' ? 'Complaint marked as duplicate.' : 'Duplicate alert dismissed.',
      complaint,
    });
  } catch (err) {
    next(err);
  }
};
