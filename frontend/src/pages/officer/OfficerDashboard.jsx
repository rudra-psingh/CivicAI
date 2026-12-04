import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  MapPin,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import CivicMap from '../../components/common/CivicMap';
import { CategoryBadge, PriorityBadge, SampleDataBadge, StatusBadge } from '../../components/common/Badges';

export default function OfficerDashboard() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeComplaint, setActiveComplaint] = useState(null);
  const [status, setStatus] = useState('In Progress');
  const [remarks, setRemarks] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadQueue = async () => {
    setLoading(true);
    try {
      const res = await api.get('/complaints');
      setComplaints(res.data.complaints || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const openModal = (c) => {
    setActiveComplaint(c);
    setStatus(c.status === 'Assigned' ? 'In Progress' : c.status);
    setRemarks('');
    setProofFile(null);
    setError('');
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!activeComplaint) return;
    setSaving(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('status', status);
      formData.append('remarks', remarks);
      if (proofFile) formData.append('proofImage', proofFile);

      await api.patch(`/complaints/${activeComplaint._id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setActiveComplaint(null);
      await loadQueue();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
    } finally {
      setSaving(false);
    }
  };

  const total = complaints.length;
  const assigned = complaints.filter((c) => c.status === 'Assigned').length;
  const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;

  return (
    <DashboardLayout
      title={user?.department?.name || 'Department Officer Workspace'}
      subtitle="Manage field complaints assigned to your department and upload verified proof of resolution"
    >
      {/* Dept Banner */}
      <div className="mb-6 rounded-2xl bg-slate-900 p-5 text-white flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500/20 text-teal-400">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">
              {user?.department?.code || 'DEPT'} &bull; SLA Target: {user?.department?.slaHours || 48} Hours
            </p>
            <h2 className="text-lg font-bold">{user?.name} — {user?.designation || 'Field Officer'}</h2>
          </div>
        </div>
        <span className="rounded-xl bg-slate-800 px-3.5 py-2 text-xs text-slate-300 border border-slate-700">
          Strict Department Isolation Enforced
        </span>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard title="Assigned Queue" value={total} subtitle="Department complaints" icon={FileText} accent="navy" />
        <StatCard title="Awaiting Start" value={assigned} subtitle="Newly assigned tasks" icon={Clock} accent="blue" />
        <StatCard title="In Progress" value={inProgress} subtitle="Field work underway" icon={Wrench} accent="amber" />
        <StatCard title="Resolved" value={resolved} subtitle="Completed with remarks" icon={CheckCircle2} accent="emerald" />
      </div>

      {loading ? (
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
      ) : (
        <div className="space-y-6">
          {/* Map */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-teal-600" /> Department Field Locations
            </h3>
            <CivicMap complaints={complaints} height="260px" />
          </div>

          {/* Assigned Queue Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h3 className="text-base font-bold text-slate-900">Assigned Department Complaints</h3>
            </div>
            {complaints.length === 0 ? (
              <p className="p-10 text-center text-sm text-slate-500">
                No complaints are currently assigned to your department.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3.5">Complaint</th>
                      <th className="px-4 py-3.5">Category</th>
                      <th className="px-4 py-3.5">Priority</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {complaints.map((c) => (
                      <tr key={c._id} className="hover:bg-slate-50">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-teal-700">{c.complaintId}</span>
                            <SampleDataBadge isSample={c.isSampleData} />
                          </div>
                          <p className="font-semibold text-slate-900">{c.title}</p>
                          <p className="text-xs text-slate-500">{c.location?.address}</p>
                        </td>
                        <td className="px-4 py-3.5"><CategoryBadge category={c.category} /></td>
                        <td className="px-4 py-3.5"><PriorityBadge priority={c.priority} /></td>
                        <td className="px-4 py-3.5"><StatusBadge status={c.status} /></td>
                        <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                          <button
                            onClick={() => openModal(c)}
                            className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                          >
                            Update / Resolve
                          </button>
                          <Link
                            to={`/complaints/${c._id}`}
                            className="inline-flex rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                          >
                            Details
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Officer Update & Resolution Proof Modal */}
      {activeComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form onSubmit={handleUpdate} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Update {activeComplaint.complaintId}
              </h3>
              <button type="button" onClick={() => setActiveComplaint(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">{activeComplaint.title}</p>
            {error && <p className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">{error}</p>}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Progress Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="Assigned">Assigned</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Field / Resolution Remarks *</label>
              <textarea
                rows={3}
                required
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Describe repair actions taken, crew dispatched, or verification notes..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Upload Proof of Resolution (Image)
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs text-slate-600 hover:border-teal-500">
                <Upload className="h-4 w-4 text-teal-600 shrink-0" />
                <span className="truncate">{proofFile ? proofFile.name : 'Choose JPG/PNG/WEBP proof photo'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveComplaint(null)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Update
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
