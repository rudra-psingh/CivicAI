const Department = require('../models/Department');
const User = require('../models/User');
const Complaint = require('../models/Complaint');
const ComplaintStatusHistory = require('../models/ComplaintStatusHistory');
const Notification = require('../models/Notification');

function daysAgo(days, hoursOffset = 0) {
  const dt = new Date();
  dt.setDate(dt.getDate() - days);
  dt.setHours(dt.getHours() - hoursOffset);
  return dt;
}

async function ensureSeeded(force = false) {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !force) {
    return { seeded: false, message: 'Database already contains records.' };
  }

  if (force) {
    await Promise.all([
      Notification.deleteMany({}),
      ComplaintStatusHistory.deleteMany({}),
      Complaint.deleteMany({}),
      User.deleteMany({}),
      Department.deleteMany({}),
    ]);
  }

  const departments = await Department.insertMany([
    {
      name: 'Public Works & Roads Department',
      code: 'PWD-ROADS',
      description: 'Asphalt repair, pothole patching, speed breakers, footpaths, and road structural safety.',
      categoriesHandled: ['Road Damage'],
      contactEmail: 'roads@civicai.gov.in',
      slaHours: 48,
      headOfficerName: 'Er. Vikram Deshmukh',
    },
    {
      name: 'Solid Waste & Sanitation Department',
      code: 'SWM-SAN',
      description: 'Door-to-door garbage collection, bin clearance, illegal dumping, and street sanitation.',
      categoriesHandled: ['Garbage'],
      contactEmail: 'sanitation@civicai.gov.in',
      slaHours: 24,
      headOfficerName: 'Meera Kulkarni',
    },
    {
      name: 'Water Supply & Municipal Jal Board',
      code: 'WS-JAL',
      description: 'Water main bursts, distribution leaks, valve repair, and drinking water quality.',
      categoriesHandled: ['Water Leakage'],
      contactEmail: 'waterboard@civicai.gov.in',
      slaHours: 24,
      headOfficerName: 'Er. Rajesh Nair',
    },
    {
      name: 'Street Lighting & Electrical Department',
      code: 'SLE-ELEC',
      description: 'LED streetlight maintenance, feeder panels, pole wiring safety, and dark zones.',
      categoriesHandled: ['Streetlight'],
      contactEmail: 'electrical@civicai.gov.in',
      slaHours: 36,
      headOfficerName: 'Er. Ananya Verma',
    },
    {
      name: 'Storm Water & Drainage Department',
      code: 'SWD-DRAIN',
      description: 'Sewer overflow, manhole covers, storm drains, culvert desilting, and waterlogging.',
      categoriesHandled: ['Drainage'],
      contactEmail: 'drainage@civicai.gov.in',
      slaHours: 24,
      headOfficerName: 'Er. Suresh Iyer',
    },
    {
      name: 'Civic Infrastructure & Parks Department',
      code: 'CIP-INFRA',
      description: 'Footbridges, public benches, bus shelters, guardrails, parks, and civic signage.',
      categoriesHandled: ['Public Infrastructure'],
      contactEmail: 'infra@civicai.gov.in',
      slaHours: 72,
      headOfficerName: 'Kavita Joshi',
    },
  ]);

  const deptByCode = {};
  for (const d of departments) deptByCode[d.code] = d;

  const [citizenHash, adminHash, officerHash] = await Promise.all([
    User.hashPassword('Citizen@123'),
    User.hashPassword('Admin@123'),
    User.hashPassword('Officer@123'),
  ]);

  const users = await User.insertMany([
    {
      name: 'Aarav Sharma',
      email: 'aarav.sharma@civicai.demo',
      passwordHash: citizenHash,
      role: 'citizen',
      phone: '+91 98765 43210',
      address: 'Sector 4, Shivajinagar, Pune',
    },
    {
      name: 'Priya Patel',
      email: 'priya.patel@civicai.demo',
      passwordHash: citizenHash,
      role: 'citizen',
      phone: '+91 98220 11445',
      address: 'Kothrud Main Road, Ward 12',
    },
    {
      name: 'Municipal Commissioner (Admin)',
      email: 'admin@civicai.demo',
      passwordHash: adminHash,
      role: 'admin',
      phone: '+91 20 2550 1000',
      designation: 'Smart City Command Administrator',
    },
    {
      name: 'Er. Vikram Deshmukh',
      email: 'roads.officer@civicai.demo',
      passwordHash: officerHash,
      role: 'officer',
      department: deptByCode['PWD-ROADS']._id,
      designation: 'Senior Executive Engineer (Roads)',
      phone: '+91 98111 22001',
    },
    {
      name: 'Meera Kulkarni',
      email: 'waste.officer@civicai.demo',
      passwordHash: officerHash,
      role: 'officer',
      department: deptByCode['SWM-SAN']._id,
      designation: 'Chief Sanitation Officer',
      phone: '+91 98111 22002',
    },
    {
      name: 'Er. Rajesh Nair',
      email: 'water.officer@civicai.demo',
      passwordHash: officerHash,
      role: 'officer',
      department: deptByCode['WS-JAL']._id,
      designation: 'Hydraulic Field Engineer',
      phone: '+91 98111 22003',
    },
    {
      name: 'Er. Ananya Verma',
      email: 'lights.officer@civicai.demo',
      passwordHash: officerHash,
      role: 'officer',
      department: deptByCode['SLE-ELEC']._id,
      designation: 'Assistant Electrical Engineer',
      phone: '+91 98111 22004',
    },
    {
      name: 'Er. Suresh Iyer',
      email: 'drainage.officer@civicai.demo',
      passwordHash: officerHash,
      role: 'officer',
      department: deptByCode['SWD-DRAIN']._id,
      designation: 'Stormwater Maintenance Officer',
      phone: '+91 98111 22005',
    },
    {
      name: 'Kavita Joshi',
      email: 'infra.officer@civicai.demo',
      passwordHash: officerHash,
      role: 'officer',
      department: deptByCode['CIP-INFRA']._id,
      designation: 'Urban Infrastructure Officer',
      phone: '+91 98111 22006',
    },
  ]);

  const userByEmail = {};
  for (const u of users) userByEmail[u.email] = u;

  const citizen1 = userByEmail['aarav.sharma@civicai.demo'];
  const citizen2 = userByEmail['priya.patel@civicai.demo'];
  const admin = userByEmail['admin@civicai.demo'];

  const officerForCode = {
    'PWD-ROADS': userByEmail['roads.officer@civicai.demo'],
    'SWM-SAN': userByEmail['waste.officer@civicai.demo'],
    'WS-JAL': userByEmail['water.officer@civicai.demo'],
    'SLE-ELEC': userByEmail['lights.officer@civicai.demo'],
    'SWD-DRAIN': userByEmail['drainage.officer@civicai.demo'],
    'CIP-INFRA': userByEmail['infra.officer@civicai.demo'],
  };

  const sampleSpecs = [
    {
      complaintId: 'CIV-2026-1001',
      citizen: citizen1._id,
      title: 'Deep pothole near Shivajinagar school crossing',
      description: 'Large crater-like pothole right before the school zebra crossing causing two-wheelers to skid during morning traffic.',
      category: 'Road Damage',
      priority: 'High',
      score: 86,
      confidence: 0.94,
      keywords: ['pothole', 'school', 'crossing', 'skid'],
      reasons: ['ML priority probabilities (High: 88%)', '+20 (Near school / student safety zone)'],
      deptCode: 'PWD-ROADS',
      status: 'Resolved',
      daysOld: 72,
      resolvedHours: 34,
      resolutionRemarks: 'Hot-mix asphalt patching completed and road markings restored.',
      location: { address: 'JM Road School Crossing, Shivajinagar', area: 'Shivajinagar', latitude: 18.5308, longitude: 73.8475 },
    },
    {
      complaintId: 'CIV-2026-1002',
      citizen: citizen2._id,
      title: 'Overflowing garbage dump near Deccan market',
      description: 'Community waste container has not been cleared for three days; rotting organic garbage blocking half the lane.',
      category: 'Garbage',
      priority: 'High',
      score: 76,
      confidence: 0.92,
      keywords: ['garbage', 'overflowing', 'dump', 'rotting'],
      reasons: ['ML priority probabilities (High: 78%)', '+12 (Overflowing civic asset)'],
      deptCode: 'SWM-SAN',
      status: 'Resolved',
      daysOld: 58,
      resolvedHours: 16,
      resolutionRemarks: 'Compactor truck cleared waste pile and area disinfected with bleaching powder.',
      location: { address: 'Deccan Gymkhana Market Lane', area: 'Deccan', latitude: 18.5158, longitude: 73.8418 },
    },
    {
      complaintId: 'CIV-2026-1003',
      citizen: citizen1._id,
      title: 'Burst drinking water pipeline flooding FC Road',
      description: 'High-pressure underground water main burst near signal junction, wasting clean water and flooding parked scooters.',
      category: 'Water Leakage',
      priority: 'High',
      score: 89,
      confidence: 0.95,
      keywords: ['water', 'burst', 'pipeline', 'flooding'],
      reasons: ['ML priority probabilities (High: 91%)', '+24 (Pressurized pipeline burst)'],
      deptCode: 'WS-JAL',
      status: 'Resolved',
      daysOld: 44,
      resolvedHours: 18,
      resolutionRemarks: 'Damaged 150mm DI pipeline collar replaced and pressure tested.',
      location: { address: 'Fergusson College Road Junction', area: 'Shivajinagar', latitude: 18.5236, longitude: 73.8411 },
    },
    {
      complaintId: 'CIV-2026-1004',
      citizen: citizen2._id,
      title: 'Six consecutive streetlights out on Kothrud bypass',
      description: 'Complete blackout across six LED poles along the highway stretch creating severe night accident hazard.',
      category: 'Streetlight',
      priority: 'High',
      score: 84,
      confidence: 0.93,
      keywords: ['streetlights', 'blackout', 'poles', 'highway'],
      reasons: ['ML priority probabilities (High: 85%)', '+22 (Wide-area lighting blackout)'],
      deptCode: 'SLE-ELEC',
      status: 'In Progress',
      daysOld: 18,
      location: { address: 'Paud Road Bypass Stretch, Kothrud', area: 'Kothrud', latitude: 18.5074, longitude: 73.8077 },
    },
    {
      complaintId: 'CIV-2026-1005',
      citizen: citizen1._id,
      title: 'Open manhole without iron cover near bus stand',
      description: 'Heavy cast-iron manhole cover missing on busy road outside Swargate bus stand exit posing fatal fall risk.',
      category: 'Drainage',
      priority: 'High',
      score: 94,
      confidence: 0.91,
      keywords: ['open manhole', 'cover', 'road', 'bus stand'],
      reasons: ['ML priority probabilities (High: 94%)', '+30 (Open manhole poses fatal fall risk)'],
      deptCode: 'SWD-DRAIN',
      status: 'In Progress',
      daysOld: 9,
      location: { address: 'Swargate Bus Terminus Exit Gate', area: 'Swargate', latitude: 18.5018, longitude: 73.8636 },
    },
    {
      complaintId: 'CIV-2026-1006',
      citizen: citizen2._id,
      title: 'Damaged pedestrian guardrail on flyover ramp',
      description: 'Steel safety railing bent and detached on the flyover curve creating risk for two-wheelers.',
      category: 'Public Infrastructure',
      priority: 'High',
      score: 78,
      confidence: 0.89,
      keywords: ['guardrail', 'railing', 'flyover', 'damaged'],
      reasons: ['ML priority probabilities (High: 80%)', '+12 (Safety infrastructure damage)'],
      deptCode: 'CIP-INFRA',
      status: 'Assigned',
      daysOld: 14,
      location: { address: 'University Flyover Curve', area: 'Aundh', latitude: 18.5529, longitude: 73.8257 },
    },
    {
      complaintId: 'CIV-2026-1007',
      citizen: citizen1._id,
      title: 'Choked stormwater drain causing stagnant water',
      description: 'Roadside storm drain inlet clogged with plastic bottles and silt causing foul stagnant water near residential gate.',
      category: 'Drainage',
      priority: 'Medium',
      score: 58,
      confidence: 0.90,
      keywords: ['drain', 'choked', 'stagnant', 'plastic'],
      reasons: ['ML priority probabilities (Medium: 74%)', '+11 (Stagnant water risk)'],
      deptCode: 'SWD-DRAIN',
      status: 'Resolved',
      daysOld: 31,
      resolvedHours: 22,
      resolutionRemarks: 'Jetting machine cleared blocked culvert and silt removed.',
      location: { address: 'Law College Road Lane 4', area: 'Erandwane', latitude: 18.5131, longitude: 73.8294 },
    },
    {
      complaintId: 'CIV-2026-1008',
      citizen: citizen2._id,
      title: 'Broken public park swing and loose bench',
      description: 'Children play swing chain snapped with sharp metal edge and wooden slats on park bench broken.',
      category: 'Public Infrastructure',
      priority: 'Medium',
      score: 55,
      confidence: 0.88,
      keywords: ['park', 'swing', 'bench', 'broken'],
      reasons: ['ML priority probabilities (Medium: 71%)', '+10 (Damaged public asset)'],
      deptCode: 'CIP-INFRA',
      status: 'Assigned',
      daysOld: 11,
      location: { address: 'Kamala Nehru Municipal Park', area: 'Deccan', latitude: 18.5189, longitude: 73.8354 },
    },
    {
      complaintId: 'CIV-2026-1009',
      citizen: citizen1._id,
      title: 'Leaking municipal water meter valve near gate',
      description: 'Main supply valve joint leaking steadily onto the street reducing water pressure in nearby apartments.',
      category: 'Water Leakage',
      priority: 'Medium',
      score: 54,
      confidence: 0.91,
      keywords: ['water', 'valve', 'leaking', 'pressure'],
      reasons: ['ML priority probabilities (Medium: 76%)', '+10 (Active water leakage)'],
      deptCode: 'WS-JAL',
      status: 'Under Review',
      daysOld: 5,
      unassigned: true,
      location: { address: 'Prabhat Road Cross Lane 2', area: 'Erandwane', latitude: 18.5162, longitude: 73.8331 },
    },
    {
      complaintId: 'CIV-2026-1010',
      citizen: citizen1._id,
      title: 'Sparking streetlight pole wire near hospital gate',
      description: 'Streetlight electrical junction box is open and sparking after rain right outside City Hospital gate.',
      category: 'Streetlight',
      priority: 'High',
      score: 92,
      confidence: 0.94,
      keywords: ['streetlight', 'sparking', 'wire', 'hospital'],
      reasons: ['ML priority probabilities (High: 92%)', '+28 (Electrical sparking)', '+22 (Near hospital)'],
      deptCode: 'SLE-ELEC',
      status: 'Submitted',
      daysOld: 2,
      unassigned: true,
      location: { address: 'Sassoon Hospital Main Entrance', area: 'Camp', latitude: 18.5256, longitude: 73.8712 },
    },
    {
      complaintId: 'CIV-2026-1011',
      citizen: citizen2._id,
      title: 'Severe potholes and cracked asphalt near Station Road',
      description: 'Multiple deep potholes filled with rainwater outside the railway station exit causing auto rickshaws to skid.',
      category: 'Road Damage',
      priority: 'High',
      score: 82,
      confidence: 0.93,
      keywords: ['potholes', 'asphalt', 'station', 'skid'],
      reasons: ['ML priority probabilities (High: 83%)', '+12 (Disrupting traffic flow)'],
      deptCode: 'PWD-ROADS',
      status: 'Assigned',
      daysOld: 4,
      location: { address: 'Pune Railway Station Auto Stand', area: 'Camp', latitude: 18.5289, longitude: 73.8744 },
    },
    {
      complaintId: 'CIV-2026-1012',
      citizen: citizen1._id,
      title: 'Deep potholes on Station Road outside railway exit',
      description: 'Huge potholes and broken tar outside railway station exit causing traffic jams and two-wheeler skids.',
      category: 'Road Damage',
      priority: 'High',
      score: 80,
      confidence: 0.92,
      keywords: ['potholes', 'tar', 'station', 'traffic'],
      reasons: ['ML priority probabilities (High: 81%)', '+12 (Disrupting traffic flow)'],
      deptCode: 'PWD-ROADS',
      status: 'Submitted',
      daysOld: 1,
      unassigned: true,
      duplicateOfIndex: 10, // points to CIV-2026-1011
      location: { address: 'Railway Station Main Exit Gate', area: 'Camp', latitude: 18.5293, longitude: 73.8748 },
    },
    {
      complaintId: 'CIV-2026-1013',
      citizen: citizen2._id,
      title: 'Minor dry leaf waste pile at garden corner',
      description: 'Small heap of dry garden leaves waiting for routine pickup near neighborhood walking track.',
      category: 'Garbage',
      priority: 'Low',
      score: 26,
      confidence: 0.87,
      keywords: ['waste', 'leaves', 'garden', 'pickup'],
      reasons: ['ML priority probabilities (Low: 82%)', '-15 (Routine maintenance request)'],
      deptCode: 'SWM-SAN',
      status: 'Resolved',
      daysOld: 65,
      resolvedHours: 14,
      resolutionRemarks: 'Composting van collected garden trimmings.',
      location: { address: 'Bhandarkar Road Corner Park', area: 'Deccan', latitude: 18.5194, longitude: 73.8371 },
    },
    {
      complaintId: 'CIV-2026-1014',
      citizen: citizen1._id,
      title: 'Faded zebra crossing paint near college campus',
      description: 'Pedestrian zebra crossing stripes are slightly faded on the quiet residential street outside library.',
      category: 'Road Damage',
      priority: 'Low',
      score: 28,
      confidence: 0.84,
      keywords: ['zebra crossing', 'faded', 'pedestrian', 'street'],
      reasons: ['ML priority probabilities (Low: 79%)', '-12 (Cosmetic/faded markings)'],
      deptCode: 'PWD-ROADS',
      status: 'Rejected',
      daysOld: 40,
      location: { address: 'Senapati Bapat Road Library Gate', area: 'Shivajinagar', latitude: 18.5321, longitude: 73.8299 },
    },
  ];

  const createdComplaints = [];
  for (let i = 0; i < sampleSpecs.length; i++) {
    const spec = sampleSpecs[i];
    const dept = deptByCode[spec.deptCode];
    const officer = officerForCode[spec.deptCode];
    const createdAt = daysAgo(spec.daysOld, 2);
    const resolvedAt = spec.status === 'Resolved' ? new Date(createdAt.getTime() + (spec.resolvedHours || 20) * 3600000) : null;

    const doc = new Complaint({
      complaintId: spec.complaintId,
      citizen: spec.citizen,
      title: spec.title,
      description: spec.description,
      category: spec.category,
      priority: spec.priority,
      location: spec.location,
      assignedDepartment: spec.unassigned ? null : dept._id,
      assignedOfficer: spec.unassigned ? null : officer._id,
      status: spec.status,
      aiMetadata: {
        predictedCategory: spec.category,
        confidence: spec.confidence,
        categoryProbabilities: { [spec.category]: spec.confidence },
        predictedPriority: spec.priority,
        priorityScore: spec.score,
        priorityReasons: spec.reasons,
        recommendedDepartment: {
          _id: dept._id,
          name: dept.name,
          code: dept.code,
          slaHours: dept.slaHours,
        },
        keywords: spec.keywords,
        imageAnalysis: { analyzed: false, visualSignals: ['Sample seed record'], fusionApplied: false },
        modelVersion: 'sklearn-tfidf-logreg-v1.0',
        reviewedByAdmin: !spec.unassigned,
      },
      resolutionDetails:
        spec.status === 'Resolved'
          ? {
              remarks: spec.resolutionRemarks || 'Resolved by field crew.',
              resolvedAt,
              resolvedBy: officer._id,
              proofImageUrl: '',
            }
          : {},
      isSampleData: true,
      createdAt,
      updatedAt: resolvedAt || createdAt,
    });

    if (spec.duplicateOfIndex !== undefined && createdComplaints[spec.duplicateOfIndex]) {
      const orig = createdComplaints[spec.duplicateOfIndex];
      doc.possibleDuplicates = [
        {
          complaint: orig._id,
          complaintId: orig.complaintId,
          title: orig.title,
          status: orig.status,
          similarityScore: 0.87,
          textSimilarity: 0.74,
          distanceMeters: 62,
          reason: 'Text similarity 74%, 62m apart, same category',
        },
      ];
      doc.duplicateStatus = 'flagged';
    }

    await doc.save();
    createdComplaints.push(doc);

    // Build realistic status history timeline
    const historyEntries = [
      {
        complaint: doc._id,
        status: 'Submitted',
        remarks: `Submitted by citizen. AI classified as ${spec.category} (${Math.round(spec.confidence * 100)}% confidence).`,
        updatedBy: spec.citizen,
        updatedByName: String(spec.citizen) === String(citizen1._id) ? citizen1.name : citizen2.name,
        updatedByRole: 'citizen',
        timestamp: createdAt,
      },
    ];

    if (['Under Review', 'Assigned', 'In Progress', 'Resolved', 'Rejected'].includes(spec.status)) {
      historyEntries.push({
        complaint: doc._id,
        status: spec.status === 'Rejected' ? 'Rejected' : 'Under Review',
        remarks:
          spec.status === 'Rejected'
            ? 'Reviewed by municipal desk; scheduled under annual routine road-painting cycle rather than emergency repair.'
            : 'Reviewed AI classification and verified ward coordinates.',
        updatedBy: admin._id,
        updatedByName: admin.name,
        updatedByRole: 'admin',
        timestamp: new Date(createdAt.getTime() + 2 * 3600000),
      });
    }

    if (['Assigned', 'In Progress', 'Resolved'].includes(spec.status)) {
      historyEntries.push({
        complaint: doc._id,
        status: 'Assigned',
        remarks: `Assigned to ${dept.name} (Officer: ${officer.name}).`,
        updatedBy: admin._id,
        updatedByName: admin.name,
        updatedByRole: 'admin',
        timestamp: new Date(createdAt.getTime() + 4 * 3600000),
      });
    }

    if (['In Progress', 'Resolved'].includes(spec.status)) {
      historyEntries.push({
        complaint: doc._id,
        status: 'In Progress',
        remarks: 'Field inspection crew dispatched and repair work initiated.',
        updatedBy: officer._id,
        updatedByName: officer.name,
        updatedByRole: 'officer',
        timestamp: new Date(createdAt.getTime() + 10 * 3600000),
      });
    }

    if (spec.status === 'Resolved') {
      historyEntries.push({
        complaint: doc._id,
        status: 'Resolved',
        remarks: spec.resolutionRemarks || 'Issue resolved and verified.',
        updatedBy: officer._id,
        updatedByName: officer.name,
        updatedByRole: 'officer',
        timestamp: resolvedAt,
      });
    }

    await ComplaintStatusHistory.insertMany(historyEntries);
  }

  await Notification.insertMany([
    {
      user: citizen1._id,
      complaint: createdComplaints[4]._id,
      complaintId: createdComplaints[4].complaintId,
      title: 'Complaint CIV-2026-1005 is In Progress',
      message: 'Storm Water & Drainage Department crew has started replacing the missing manhole cover.',
      type: 'status_update',
      isRead: false,
    },
    {
      user: citizen1._id,
      complaint: createdComplaints[0]._id,
      complaintId: createdComplaints[0].complaintId,
      title: 'Complaint CIV-2026-1001 Resolved',
      message: 'Pothole near Shivajinagar school crossing has been repaired.',
      type: 'resolution',
      isRead: true,
    },
    {
      user: admin._id,
      complaint: createdComplaints[11]._id,
      complaintId: createdComplaints[11].complaintId,
      title: 'AI Duplicate Alert: CIV-2026-1012',
      message: '87% match with CIV-2026-1011 (62m apart) on Station Road. Please review.',
      type: 'duplicate_alert',
      isRead: false,
    },
    {
      user: officerForCode['PWD-ROADS']._id,
      complaint: createdComplaints[10]._id,
      complaintId: createdComplaints[10].complaintId,
      title: 'New High-Priority Road Damage Assigned',
      message: 'CIV-2026-1011 at Pune Railway Station Auto Stand requires action within 48h SLA.',
      type: 'assignment',
      isRead: false,
    },
  ]);

  return {
    seeded: true,
    departments: departments.length,
    users: users.length,
    complaints: createdComplaints.length,
  };
}

module.exports = { ensureSeeded };
