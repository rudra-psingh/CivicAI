import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BrainCircuit,
  Building2,
  CheckCircle2,
  CopyCheck,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Sparkles,
  Upload,
  User,
} from 'lucide-react';
import api, { getImageUrl } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusTimeline from '../../components/common/StatusTimeline';
import CivicMap from '../../components/common/CivicMap';
import { CategoryBadge, PriorityBadge, SampleDataBadge, StatusBadge } from '../../components/common/Badges';

const CATEGORIES = ['Road Damage', 'Garbage', 'Water Leakage', 'Streetlight', 'Drainage', 'Public Infrastructure'];
const PRIORITIES = ['High', 'Medium', 'Low'];
const STATUSES = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Rejected'];

export default function ComplaintDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  // Admin / Officer action state
  const [assignDeptId, setAssignDeptId] = useState('');
  const [assignOfficerId, setAssignOfficerId] = useState('');
  const [assignRemarks, setAssignRemarks] = useState('');

  const [newStatus, setNewStatus] = useState('');
  const [statusRemarks, setStatusRemarks] = useState('');
  const [proofFile, setProofFile] = useState(null);

  const [aiCat, setAiCat] = useState('');
  const [aiPrio, setAiPrio] = useState('');
  const [aiReason, setAiReason] = useState('');

  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/complaints/${id}`);
      const c = res.data.complaint;
      setComplaint(c);
      setHistory(res.data.history || []);
      setNewStatus(c.status);
      setAiCat(c.category);
      setAiPrio(c.priority);
      setAssignDeptId(c.assignedDepartment?._id || '');
      setAssignOfficerId(c.assignedOfficer?._id || '');

      if (user?.role === 'admin') {
        const deptRes = await api.get('/departments');
        setDepartments(deptRes.data.departments || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load complaint details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!assignDeptId) return;
    setBusy(true);
    setActionMsg('');
    try {
      await api.patch(`/complaints/${id}/assign`, {
        departmentId: assignDeptId,
        officerId: assignOfficerId || undefined,
        remarks: assignRemarks,
      });
      setActionMsg('Department assignment updated.');
      setAssignRemarks('');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Assignment failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setBusy(true);
    setActionMsg('');
    try {
      const formData = new FormData();
      formData.append('status', newStatus);
      formData.append('remarks', statusRemarks);
      if (proofFile) formData.append('proofImage', proofFile);

      await api.patch(`/complaints/${id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setActionMsg(`Status updated to ${newStatus}.`);
      setStatusRemarks('');
      setProofFile(null);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Status update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleAIReview = async (e) => {
    e.preventDefault();
    setBusy(true);
    setActionMsg('');
    try {
      await api.patch(`/complaints/${id}/ai-review`, {
        category: aiCat,
        priority: aiPrio,
        reason: aiReason,
      });
      setActionMsg('AI classification review saved.');
      setAiReason('');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save AI review.');
    } finally {
      setBusy(false);
    }
  };

  const backLink = user?.role === 'admin' ? '/admin/complaints' : user?.role === 'officer' ? '/officer' : '/citizen/complaints';
  const selectedDeptObj = departments.find((d) => d._id === assignDeptId);

  return (
    <DashboardLayout
      title={complaint ? `${complaint.complaintId} — Details` : 'Complaint Details'}
      subtitle="Complete lifecycle timeline, AI classification report, location, and resolution proof"
    >
      <div className="mb-4">
        <Link to={backLink} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-teal-700">
          <ArrowLeft className="h-4 w-4" /> Back to List
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      )}
      {actionMsg && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> {actionMsg}
        </div>
      )}

      {loading ? (
        <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
      ) : !complaint ? null : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Main Detail Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-teal-700">{complaint.complaintId}</span>
                  <SampleDataBadge isSample={complaint.isSampleData} />
                </div>
                <StatusBadge status={complaint.status} />
              </div>

              <h2 className="text-xl font-bold text-slate-900">{complaint.title}</h2>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{complaint.description}</p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <CategoryBadge category={complaint.category} />
                <PriorityBadge priority={complaint.priority} />
                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-teal-700" />
                  {complaint.location?.address} ({complaint.location?.area})
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 pt-3 border-t border-slate-100 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-slate-400" />
                  <span>
                    Citizen: <b className="text-slate-900">{complaint.citizen?.name}</b>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-slate-400" />
                  <span>
                    Department:{' '}
                    <b className="text-slate-900">{complaint.assignedDepartment?.name || 'Unassigned'}</b>
                  </span>
                </div>
              </div>

              {/* Uploaded Evidence & Proof Photos */}
              {(complaint.imageUrl || complaint.resolutionDetails?.proofImageUrl) && (
                <div className="grid gap-4 sm:grid-cols-2 pt-3 border-t border-slate-100">
                  {complaint.imageUrl && (
                    <div>
                      <p className="mb-1.5 text-xs font-semibold text-slate-700 flex items-center gap-1">
                        <ImageIcon className="h-3.5 w-3.5" /> Citizen Uploaded Photo
                      </p>
                      <img
                        src={getImageUrl(complaint.imageUrl)}
                        alt="Citizen issue evidence"
                        className="h-48 w-full rounded-xl object-cover border border-slate-200"
                      />
                    </div>
                  )}
                  {complaint.resolutionDetails?.proofImageUrl && (
                    <div>
                      <p className="mb-1.5 text-xs font-semibold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Resolution Proof Photo
                      </p>
                      <img
                        src={getImageUrl(complaint.resolutionDetails.proofImageUrl)}
                        alt="Proof of resolution"
                        className="h-48 w-full rounded-xl object-cover border border-emerald-200"
                      />
                    </div>
                  )}
                </div>
              )}

              {complaint.resolutionDetails?.remarks && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">Resolution Remarks</p>
                  <p className="mt-1 text-sm text-emerald-950">{complaint.resolutionDetails.remarks}</p>
                  {complaint.resolutionDetails.resolvedAt && (
                    <p className="mt-1 text-[11px] text-emerald-700">
                      Resolved on {new Date(complaint.resolutionDetails.resolvedAt).toLocaleString()}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* AI Intelligence Report */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <BrainCircuit className="h-5 w-5 text-teal-600" />
                  AI Classification & Explainability
                </h3>
                <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                  {complaint.aiMetadata?.modelVersion}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-3 text-xs">
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
                  <p className="text-slate-500">AI Predicted Category</p>
                  <p className="mt-1 font-bold text-slate-900">{complaint.aiMetadata?.predictedCategory}</p>
                  <p className="text-teal-700 font-semibold">
                    {Math.round((complaint.aiMetadata?.confidence || 0) * 100)}% confidence
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
                  <p className="text-slate-500">AI Priority Score</p>
                  <p className="mt-1 font-bold text-slate-900">
                    {complaint.aiMetadata?.predictedPriority} ({complaint.aiMetadata?.priorityScore}/100)
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
                  <p className="text-slate-500">Admin Verification</p>
                  <p className="mt-1 font-bold text-slate-900">
                    {complaint.aiMetadata?.reviewedByAdmin ? 'Verified / Reviewed' : 'Pending Review'}
                  </p>
                </div>
              </div>

              {complaint.aiMetadata?.keywords?.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-600 mr-1">Keywords:</span>
                  {complaint.aiMetadata.keywords.map((kw) => (
                    <span key={kw} className="rounded-md bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800 border border-teal-200">
                      {kw}
                    </span>
                  ))}
                </div>
              )}

              {complaint.aiMetadata?.priorityReasons?.length > 0 && (
                <ul className="space-y-1 text-xs text-slate-600">
                  {complaint.aiMetadata.priorityReasons.map((r, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                      {r}
                    </li>
                  ))}
                </ul>
              )}

              {complaint.possibleDuplicates?.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                    <CopyCheck className="h-4 w-4" />
                    AI Duplicate Detection Matches ({complaint.possibleDuplicates.length})
                  </p>
                  <div className="mt-2 space-y-2">
                    {complaint.possibleDuplicates.map((d, idx) => (
                      <div key={idx} className="rounded-lg bg-white p-2.5 text-xs border border-amber-200 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-slate-900">{d.complaintId}</span> — {d.title}
                          <p className="text-[11px] text-slate-500">{d.reason}</p>
                        </div>
                        <span className="shrink-0 rounded-md bg-amber-100 px-2 py-0.5 font-bold text-amber-800">
                          {Math.round((d.similarityScore || 0) * 100)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Map Location */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-teal-600" /> Exact Issue Location
              </h3>
              <CivicMap complaints={[complaint]} height="240px" />
            </div>
          </div>

          {/* Right Column: Role Controls + Status Timeline */}
          <div className="lg:col-span-5 space-y-6">
            {/* Admin Assignment & AI Review Controls */}
            {user?.role === 'admin' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
                <h3 className="text-base font-bold text-slate-900">Administrator Actions</h3>

                <form onSubmit={handleAssign} className="space-y-3 border-b border-slate-100 pb-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Assign Department & Officer</p>
                  <select
                    required
                    value={assignDeptId}
                    onChange={(e) => {
                      setAssignDeptId(e.target.value);
                      setAssignOfficerId('');
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  >
                    <option value="">Select Department...</option>
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>

                  {selectedDeptObj?.officers?.length > 0 && (
                    <select
                      value={assignOfficerId}
                      onChange={(e) => setAssignOfficerId(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                    >
                      <option value="">Auto-assign primary officer</option>
                      {selectedDeptObj.officers.map((o) => (
                        <option key={o._id} value={o._id}>
                          {o.name} — {o.designation}
                        </option>
                      ))}
                    </select>
                  )}

                  <input
                    type="text"
                    value={assignRemarks}
                    onChange={(e) => setAssignRemarks(e.target.value)}
                    placeholder="Optional assignment instructions..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  />

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                  >
                    {busy ? 'Saving...' : 'Assign to Department'}
                  </button>
                </form>

                <form onSubmit={handleAIReview} className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Review / Override AI Prediction
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={aiCat}
                      onChange={(e) => setAiCat(e.target.value)}
                      className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                    <select
                      value={aiPrio}
                      onChange={(e) => setAiPrio(e.target.value)}
                      className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    value={aiReason}
                    onChange={(e) => setAiReason(e.target.value)}
                    placeholder="Verification or override note..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-xl border border-teal-600 bg-teal-50 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                  >
                    Confirm / Save AI Review
                  </button>
                </form>
              </div>
            )}

            {/* Admin or Officer Status Update */}
            {(user?.role === 'admin' || user?.role === 'officer') && (
              <form onSubmit={handleStatusUpdate} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                <h3 className="text-base font-bold text-slate-900">Update Progress & Resolution</h3>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                >
                  {(user.role === 'officer'
                    ? ['Assigned', 'In Progress', 'Resolved', 'Rejected']
                    : STATUSES
                  ).map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
                <textarea
                  rows={3}
                  value={statusRemarks}
                  onChange={(e) => setStatusRemarks(e.target.value)}
                  placeholder="Enter field inspection or resolution remarks..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-600 hover:border-teal-500">
                  <Upload className="h-4 w-4 text-teal-600 shrink-0" />
                  <span className="truncate">
                    {proofFile ? proofFile.name : 'Upload Proof of Resolution Photo (Optional)'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Status Update
                </button>
              </form>
            )}

            {/* Status Timeline */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold text-slate-900 mb-4">Complete Status History</h3>
              <StatusTimeline history={history} currentStatus={complaint.status} />
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
