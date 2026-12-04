const fs = require('fs');
const path = require('path');

const AI_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

const DEPT_FALLBACK_MAP = {
  'Road Damage': { name: 'Public Works & Roads Department', code: 'PWD-ROADS', slaHours: 48 },
  Garbage: { name: 'Solid Waste & Sanitation Department', code: 'SWM-SAN', slaHours: 24 },
  'Water Leakage': { name: 'Water Supply & Municipal Jal Board', code: 'WS-JAL', slaHours: 24 },
  Streetlight: { name: 'Street Lighting & Electrical Department', code: 'SLE-ELEC', slaHours: 36 },
  Drainage: { name: 'Storm Water & Drainage Department', code: 'SWD-DRAIN', slaHours: 24 },
  'Public Infrastructure': { name: 'Civic Infrastructure & Parks Department', code: 'CIP-INFRA', slaHours: 72 },
};

const KEYWORD_LEXICON = {
  'Road Damage': ['pothole', 'road', 'asphalt', 'crack', 'speed breaker', 'tar', 'footpath', 'pavement', 'highway', 'crater', 'cave-in'],
  Garbage: ['garbage', 'trash', 'waste', 'dustbin', 'litter', 'dump', 'stench', 'sweeping', 'debris', 'plastic', 'carcass'],
  'Water Leakage': ['water', 'pipe', 'pipeline', 'leak', 'burst', 'valve', 'tap', 'tank', 'drinking', 'seepage', 'hydrant'],
  Streetlight: ['streetlight', 'light', 'lamp', 'pole', 'dark', 'bulb', 'led', 'blackout', 'sparking', 'flicker', 'wire'],
  Drainage: ['drain', 'drainage', 'sewer', 'sewage', 'manhole', 'waterlogging', 'gutter', 'culvert', 'stagnant', 'nullah', 'overflowing'],
  'Public Infrastructure': ['bench', 'park', 'bus shelter', 'railing', 'guardrail', 'footbridge', 'signage', 'toilet', 'wall', 'swing', 'signal'],
};

function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function fallbackAnalyze(title, description) {
  const text = `${title} ${description}`.toLowerCase();
  const scores = {};
  const matchedKeywords = [];

  for (const [category, words] of Object.entries(KEYWORD_LEXICON)) {
    let score = 0.05;
    for (const w of words) {
      if (text.includes(w)) {
        score += 1;
        matchedKeywords.push(w);
      }
    }
    scores[category] = score;
  }

  const total = Object.values(scores).reduce((acc, v) => acc + v, 0);
  const probs = {};
  for (const [k, v] of Object.entries(scores)) {
    probs[k] = Number((v / total).toFixed(4));
  }

  const sorted = Object.entries(probs).sort((a, b) => b[1] - a[1]);
  const [predictedCategory, confidence] = sorted[0];

  let priorityScore = 45;
  const reasons = ['Baseline JS keyword scoring (FastAPI ML offline fallback)'];
  const highWords = ['hospital', 'school', 'accident', 'open manhole', 'sparking', 'live wire', 'burst', 'flooding', 'collapse', 'highway', 'raw sewage'];
  const lowWords = ['minor', 'small', 'slight', 'faded', 'routine'];

  for (const hw of highWords) {
    if (text.includes(hw)) {
      priorityScore += 22;
      reasons.push(`Critical term detected: "${hw}"`);
    }
  }
  for (const lw of lowWords) {
    if (text.includes(lw)) {
      priorityScore -= 15;
      reasons.push(`Low-severity indicator: "${lw}"`);
    }
  }

  priorityScore = Math.max(10, Math.min(98, priorityScore));
  const predictedPriority = priorityScore >= 68 ? 'High' : priorityScore >= 40 ? 'Medium' : 'Low';

  return {
    predictedCategory,
    confidence,
    categoryProbabilities: probs,
    predictedPriority,
    priorityScore,
    priorityReasons: reasons,
    recommendedDepartment: DEPT_FALLBACK_MAP[predictedCategory],
    keywords: [...new Set(matchedKeywords)].slice(0, 5),
    imageAnalysis: { analyzed: false, visualSignals: ['Fallback mode: image skipped'], fusionApplied: false },
    modelVersion: 'js-fallback-v1',
  };
}

function fallbackDuplicates(title, description, latitude, longitude, existingComplaints) {
  const tokenize = (s) =>
    new Set(
      String(s || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 2)
    );
  const targetTokens = tokenize(`${title} ${description}`);
  const duplicates = [];

  for (const c of existingComplaints) {
    const otherTokens = tokenize(`${c.title} ${c.description}`);
    let intersection = 0;
    for (const t of targetTokens) {
      if (otherTokens.has(t)) intersection++;
    }
    const union = new Set([...targetTokens, ...otherTokens]).size || 1;
    const jaccard = intersection / union;
    let dist = null;
    if (latitude != null && longitude != null && c.latitude != null && c.longitude != null) {
      dist = haversineMeters(latitude, longitude, c.latitude, c.longitude);
    }
    const score = Math.min(0.99, jaccard * 0.8 + (dist !== null && dist <= 500 ? 0.25 : 0));
    if ((dist !== null && dist <= 500 && score >= 0.4) || jaccard >= 0.5) {
      duplicates.push({
        id: c.id || String(c._id),
        complaintId: c.complaintId,
        title: c.title,
        status: c.status,
        textSimilarity: Number(jaccard.toFixed(3)),
        similarityScore: Number(score.toFixed(3)),
        distanceMeters: dist !== null ? Math.round(dist) : null,
        reason: `Fallback lexical overlap ${Math.round(jaccard * 100)}%${dist !== null ? `, ${Math.round(dist)}m apart` : ''}`,
      });
    }
  }
  duplicates.sort((a, b) => b.similarityScore - a.similarityScore);
  return { duplicates: duplicates.slice(0, 5), checkedCount: existingComplaints.length };
}

async function analyzeComplaint({ title, description, imagePath = null }) {
  try {
    if (imagePath && fs.existsSync(imagePath)) {
      const fileBuffer = await fs.promises.readFile(imagePath);
      const ext = path.extname(imagePath).toLowerCase();
      const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      const form = new FormData();
      form.append('title', title);
      form.append('description', description);
      form.append('image', new Blob([fileBuffer], { type: mime }), path.basename(imagePath));

      const res = await fetch(`${AI_URL}/analyze-upload`, {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) throw new Error(`AI service HTTP ${res.status}`);
      return await res.json();
    }

    const res = await fetch(`${AI_URL}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`AI service HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn(`[AI Service] FastAPI unreachable (${err.message}), using JS fallback.`);
    return fallbackAnalyze(title, description);
  }
}

async function detectDuplicates({ title, description, category, latitude, longitude, existingComplaints }) {
  try {
    const res = await fetch(`${AI_URL}/detect-duplicates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        description,
        category,
        latitude,
        longitude,
        existingComplaints,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`AI service HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn(`[AI Service] Duplicate API fallback (${err.message})`);
    return fallbackDuplicates(title, description, latitude, longitude, existingComplaints);
  }
}

async function getModelInfo() {
  try {
    const res = await fetch(`${AI_URL}/model-info`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { online: true, ...(await res.json()) };
  } catch (err) {
    return {
      online: false,
      modelVersion: 'js-fallback-v1',
      error: err.message,
    };
  }
}

async function getAnalyticsInsights(complaints) {
  try {
    const res = await fetch(`${AI_URL}/analytics/insights`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ complaints }),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (_err) {
    return null;
  }
}

module.exports = {
  analyzeComplaint,
  detectDuplicates,
  getModelInfo,
  getAnalyticsInsights,
};
