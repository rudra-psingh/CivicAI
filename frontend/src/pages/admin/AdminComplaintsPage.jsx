import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Filter, Search, X } from 'lucide-react';
import api from '../../api/client';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { CategoryBadge, PriorityBadge, SampleDataBadge, StatusBadge } from '../../components/common/Badges';

const CATEGORIES = ['All', 'Road Damage', 'Garbage', 'Water Leakage', 'Streetlight', 'Drainage', 'Public Infrastructure'];
const PRIORITIES = ['All', 'High', 'Medium', 'Low'];
const STATUSES = ['All', 'Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Rejected'];

export default function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    category: 'All',
    priority: 'All',
    status: 'All',
    area: '',
    isSampleData: '',
  });
  const [loading, setLoading] = useState(true);
  const [assignModal, setAssignModal] = useState(null);
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedOfficer, setSelectedOfficer] = useState('');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const loadComplaints = async () => {
    setLoading(true);
    try {
      const res = await api.get('/complaints', { params: filters });
      setComplaints(res.data.complaints || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.get('/departments').then((res) => setDepartments(res.data.departments || []));
  }, []);

  useEffect(() => {
    loadComplaints();
  }, [filters.category, filters.priority, filters.status, filters.isSampleData]);

  const openAssign = (c) => {
    setAssignModal(c);
    setSelectedDept(c.assignedDepartment?._id || c.aiMetadata?.recommendedDepartment?._id || '');
    setSelectedOfficer(c.assignedOfficer?._id || '');
    setRemarks('');
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignModal || !selectedDept) return;
    setSaving(true);
    try {
      await api.patch(`/complaints/${assignModal._id}/assign`, {
        departmentId: selectedDept,
        officerId: selectedOfficer || undefined,
        remarks,
      });
      setAssignModal(null);
      await loadComplaints();
    } finally {
      setSaving(false);
    }
  };

  const activeDept = departments.find((d) => d._id === selectedDept);

  return (
    <DashboardLayout
      title="All Municipal Complaints"
      subtitle="Search, filter, review AI predictions, and dispatch issues to municipal departments"
    >
      {/* Filters Bar */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          <Filter className="h-3.5 w-3.5 text-teal-600" /> Search & Multi-Filter
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && loadComplaints()}
              placeholder="ID, title, or street..."
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>
            ))}
          </select>
          <select
            value={filters.priority}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p === 'All' ? 'All Priorities' : p}</option>
            ))}
          </select>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>
            ))}
          </select>
          <div className="flex gap-2">
            <select
              value={filters.isSampleData}
              onChange={(e) => setFilters({ ...filters, isSampleData: e.target.value })}
              className="flex-1 rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
            >
              <option value="">All Sources</option>
              <option value="false">Live Reports</option>
              <option value="true">Demo Seed</option>
            </select>
            <button
              onClick={loadComplaints}
              className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Go
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      ) : complaints.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No complaints match your selected filters.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Complaint & Location</th>
                  <th className="px-4 py-3.5">AI Category</th>
                  <th className="px-4 py-3.5">Priority</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Department</th>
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
                        {c.duplicateStatus === 'flagged' && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            Possible Dup
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-semibold text-slate-900">{c.title}</p>
                      <p className="text-xs text-slate-500">
                        {c.location?.address} &bull; {c.location?.area}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <CategoryBadge category={c.category} />
                      <p className="mt-1 text-[11px] text-slate-400">
                        AI conf: {Math.round((c.aiMetadata?.confidence || 0) * 100)}%
                      </p>
                    </td>
                    <td className="px-4 py-3.5"><PriorityBadge priority={c.priority} /></td>
                    <td className="px-4 py-3.5"><StatusBadge status={c.status} /></td>
                    <td className="px-4 py-3.5 text-xs">
                      {c.assignedDepartment ? (
                        <div>
                          <p className="font-semibold text-slate-800">{c.assignedDepartment.name}</p>
                          <p className="text-slate-500">{c.assignedOfficer?.name || 'Dept Queue'}</p>
                        </div>
                      ) : (
                        <span className="text-amber-700 font-medium">
                          AI Rec: {c.aiMetadata?.recommendedDepartment?.code || 'Assign'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => openAssign(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Building2 className="h-3.5 w-3.5" /> Assign
                      </button>
                      <Link
                        to={`/complaints/${c._id}`}
                        className="inline-flex rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-600 transition-colors"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick Assign Modal */}
      {assignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form onSubmit={handleAssignSubmit} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Assign {assignModal.complaintId}</h3>
              <button type="button" onClick={() => setAssignModal(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">{assignModal.title}</p>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Target Department</label>
              <select
                required
                value={selectedDept}
                onChange={(e) => {
                  setSelectedDept(e.target.value);
                  setSelectedOfficer('');
                }}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Choose department...</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>{d.name}</option>
                ))}
              </select>
            </div>
            {activeDept?.officers?.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Field Officer</label>
                <select
                  value={selectedOfficer}
                  onChange={(e) => setSelectedOfficer(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Auto-assign primary officer</option>
                  {activeDept.officers.map((o) => (
                    <option key={o._id} value={o._id}>{o.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Assignment Remarks</label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Instructions for department team..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAssignModal(null)} className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700">
                {saving ? 'Assigning...' : 'Confirm Assignment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
