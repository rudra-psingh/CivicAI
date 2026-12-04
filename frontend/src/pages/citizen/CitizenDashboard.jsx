import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  MapPin,
  Sparkles,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import CivicMap from '../../components/common/CivicMap';
import StatusTimeline from '../../components/common/StatusTimeline';
import { CategoryBadge, PriorityBadge, SampleDataBadge, StatusBadge } from '../../components/common/Badges';

export default function CitizenDashboard() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [selectedHistory, setSelectedHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/complaints')
      .then((res) => {
        const list = res.data.complaints || [];
        setComplaints(list);
        if (list.length > 0) {
          loadTimeline(list[0]);
        }
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load your complaints.'))
      .finally(() => setLoading(false));
  }, []);

  const loadTimeline = async (complaint) => {
    setSelectedComplaint(complaint);
    try {
      const res = await api.get(`/complaints/${complaint._id}`);
      setSelectedHistory(res.data.history || []);
    } catch {
      setSelectedHistory([]);
    }
  };

  const total = complaints.length;
  const pending = complaints.filter((c) => ['Submitted', 'Under Review', 'Assigned', 'In Progress'].includes(c.status)).length;
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;
  const highPriority = complaints.filter((c) => c.priority === 'High' && c.status !== 'Resolved').length;

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.name?.split(' ')[0] || 'Citizen'}`}
      subtitle="Track your submitted civic issues, AI classifications, and municipal progress"
    >
      {/* Welcome Banner + Quick Report */}
      <div className="mb-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-teal-900 p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Assisted Civic Reporting
          </div>
          <h2 className="mt-2 text-xl sm:text-2xl font-bold">See an infrastructure issue in your neighborhood?</h2>
          <p className="mt-1 text-sm text-slate-300">
            Upload a photo, pin the location, and let CivicAI auto-classify and route it to the right municipal team.
          </p>
        </div>
        <Link
          to="/citizen/report"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg hover:bg-teal-400 transition-colors"
        >
          <FilePlus2 className="h-4 w-4" />
          Quick Report Issue
        </Link>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      )}

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard title="Total Submitted" value={total} subtitle="All your civic reports" icon={FileText} accent="navy" />
        <StatCard title="Active / Pending" value={pending} subtitle="Under review or in progress" icon={Clock} accent="amber" />
        <StatCard title="Resolved Issues" value={resolved} subtitle="Verified completions" icon={CheckCircle2} accent="emerald" />
        <StatCard title="High Priority Open" value={highPriority} subtitle="Critical safety attention" icon={AlertTriangle} accent="rose" />
      </div>

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Recent Complaints + Map */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Recent Complaints</h3>
                  <p className="text-xs text-slate-500">Click any row to inspect its live status timeline</p>
                </div>
                <Link to="/citizen/complaints" className="text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1">
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {complaints.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
                  <p className="text-sm font-medium text-slate-700">You haven’t submitted any complaints yet.</p>
                  <Link
                    to="/citizen/report"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    <FilePlus2 className="h-3.5 w-3.5" /> Submit Your First Issue
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {complaints.slice(0, 5).map((c) => {
                    const isSelected = selectedComplaint?._id === c._id;
                    return (
                      <div
                        key={c._id}
                        onClick={() => loadTimeline(c)}
                        className={`cursor-pointer rounded-xl border p-3.5 transition-all ${
                          isSelected
                            ? 'border-teal-500 bg-teal-50/30 ring-1 ring-teal-500/30'
                            : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-teal-700">{c.complaintId}</span>
                            <SampleDataBadge isSample={c.isSampleData} />
                          </div>
                          <StatusBadge status={c.status} />
                        </div>
                        <h4 className="mt-1.5 text-sm font-semibold text-slate-900">{c.title}</h4>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <CategoryBadge category={c.category} />
                            <PriorityBadge priority={c.priority} />
                          </div>
                          <Link
                            to={`/complaints/${c._id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-xs font-semibold text-slate-700 hover:text-teal-700"
                          >
                            Full Details →
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Interactive Map */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <MapPin className="h-4 w-4 text-teal-600" />
                <h3 className="text-base font-bold text-slate-900">Your Reported Issues Map</h3>
              </div>
              <CivicMap complaints={complaints} height="300px" onSelectComplaint={loadTimeline} />
            </div>
          </div>

          {/* Status Timeline Panel */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sticky top-24">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Complaint Status Timeline</h3>
                  <p className="text-xs text-slate-500">
                    {selectedComplaint ? `${selectedComplaint.complaintId} — ${selectedComplaint.title}` : 'Select a complaint'}
                  </p>
                </div>
                {selectedComplaint && (
                  <Link
                    to={`/complaints/${selectedComplaint._id}`}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    Open
                  </Link>
                )}
              </div>

              {selectedComplaint ? (
                <StatusTimeline history={selectedHistory} currentStatus={selectedComplaint.status} />
              ) : (
                <p className="py-10 text-center text-sm text-slate-500">
                  Submit or select a complaint to view its step-by-step progress timeline.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
