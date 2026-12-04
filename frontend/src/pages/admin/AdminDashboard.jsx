import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  CopyCheck,
  FileText,
  Flame,
  Wrench,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../../api/client';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import { CategoryBadge, PriorityBadge, SampleDataBadge, StatusBadge } from '../../components/common/Badges';

const PIE_COLORS = ['#0f172a', '#0d9488', '#2563eb', '#f59e0b', '#6366f1', '#e11d48'];

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [duplicateAlerts, setDuplicateAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/analytics/dashboard'),
      api.get('/complaints?limit=8'),
      api.get('/complaints/duplicates/alerts'),
    ])
      .then(([aRes, cRes, dRes]) => {
        setAnalytics(aRes.data);
        setRecentComplaints(cRes.data.complaints || []);
        setDuplicateAlerts(dRes.data.alerts || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const summary = analytics?.summary || {};

  return (
    <DashboardLayout
      title="Municipal Command Center"
      subtitle="City-wide complaint analytics, AI duplicate alerts, and department SLA performance"
    >
      {loading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Data Source Distinction Notice */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-xs text-slate-600 shadow-sm">
            <div>
              Showing <b className="text-slate-900">{summary.total || 0}</b> total records:{' '}
              <span className="font-semibold text-teal-700">{summary.liveCount || 0} live citizen reports</span> &bull;{' '}
              <span className="font-medium text-slate-600">{summary.sampleCount || 0} demonstration seed records</span>
            </div>
            <div className="flex items-center gap-3">
              <span>
                Avg Resolution Time: <b className="text-slate-900">{summary.avgResolutionHours || 0} hrs</b>
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                  analytics?.aiModelInfo?.online
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {analytics?.aiModelInfo?.online ? 'FastAPI ML Online' : 'JS Fallback Mode'}
              </span>
            </div>
          </div>

          {/* 5 Primary KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard title="Total Complaints" value={summary.total || 0} subtitle="Citywide reports" icon={FileText} accent="navy" />
            <StatCard title="Pending Review" value={summary.pending || 0} subtitle="Submitted & assigned" icon={Clock} accent="blue" />
            <StatCard title="In Progress" value={summary.inProgress || 0} subtitle="Active field teams" icon={Wrench} accent="amber" />
            <StatCard title="Resolved" value={summary.resolved || 0} subtitle="Verified closures" icon={CheckCircle2} accent="emerald" />
            <StatCard title="High Priority" value={summary.highPriority || 0} subtitle="Open urgent hazards" icon={Flame} accent="rose" />
          </div>

          {/* Charts Row 1: Trends & Category Pie */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4">
                <h3 className="text-base font-bold text-slate-900">Complaint Trends</h3>
                <p className="text-xs text-slate-500">Submitted vs Resolved complaints over recent months</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics?.monthlyTrends || []}>
                    <defs>
                      <linearGradient id="colorSub" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0f172a" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#0f172a" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorRes" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0d9488" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="submitted" name="Submitted" stroke="#0f172a" fillOpacity={1} fill="url(#colorSub)" strokeWidth={2} />
                    <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#0d9488" fillOpacity={1} fill="url(#colorRes)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4">
                <h3 className="text-base font-bold text-slate-900">Category Distribution</h3>
                <p className="text-xs text-slate-500">AI-classified issue breakdown</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics?.categoryDistribution || []}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={52}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {(analytics?.categoryDistribution || []).map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Monthly Statistics Bar Chart + AI Duplicate Detection Alerts */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4">
                <h3 className="text-base font-bold text-slate-900">Monthly Complaint Statistics</h3>
                <p className="text-xs text-slate-500">Volume comparison including High-Priority cases</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.monthlyTrends || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="submitted" name="Total" fill="#0f172a" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="highPriority" name="High Priority" fill="#e11d48" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="resolved" name="Resolved" fill="#0d9488" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* AI Duplicate Alerts */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <CopyCheck className="h-4 w-4 text-amber-600" />
                    AI Duplicate Detection Alerts
                  </h3>
                  <p className="text-xs text-slate-500">Cosine text similarity + GPS proximity</p>
                </div>
                <Link to="/admin/duplicates" className="text-xs font-semibold text-teal-700 hover:underline">
                  Manage →
                </Link>
              </div>

              {duplicateAlerts.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 text-center">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                  <p className="mt-2 text-sm font-medium text-slate-700">No unresolved duplicate flags</p>
                </div>
              ) : (
                <div className="space-y-3 overflow-y-auto max-h-64">
                  {duplicateAlerts.map((a) => (
                    <div key={a._id} className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{a.complaintId}</span>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                          {Math.round((a.possibleDuplicates?.[0]?.similarityScore || 0) * 100)}% Match
                        </span>
                      </div>
                      <p className="mt-1 font-medium text-slate-800">{a.title}</p>
                      <p className="mt-1 text-slate-600">
                        Similar to <b>{a.possibleDuplicates?.[0]?.complaintId}</b> ({a.possibleDuplicates?.[0]?.reason})
                      </p>
                      <Link
                        to="/admin/duplicates"
                        className="mt-2 inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
                      >
                        Review Side-by-Side <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Department-wise Performance */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Department-Wise Performance</h3>
                <p className="text-xs text-slate-500">Assigned workload, resolution rate, and SLA tracking</p>
              </div>
              <Link to="/admin/analytics" className="text-xs font-semibold text-teal-700 hover:underline">
                Full AI & SLA Report →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">SLA Target</th>
                    <th className="px-4 py-3">Assigned</th>
                    <th className="px-4 py-3">In Progress</th>
                    <th className="px-4 py-3">Resolved</th>
                    <th className="px-4 py-3">Resolution Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(analytics?.departmentPerformance || []).map((dept) => (
                    <tr key={dept.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-900">{dept.name}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{dept.slaHours}h</td>
                      <td className="px-4 py-3 font-medium">{dept.totalAssigned}</td>
                      <td className="px-4 py-3 text-amber-700 font-medium">{dept.inProgress}</td>
                      <td className="px-4 py-3 text-emerald-700 font-medium">{dept.resolved}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-teal-600"
                              style={{ width: `${dept.resolutionRate}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold text-slate-700">{dept.resolutionRate}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Complaints Table */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Recent Complaints</h3>
              <Link to="/admin/complaints" className="text-xs font-semibold text-teal-700 hover:underline">
                Search & Filter All →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">ID & Title</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentComplaints.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-teal-700">{c.complaintId}</span>
                          <SampleDataBadge isSample={c.isSampleData} />
                        </div>
                        <p className="font-medium text-slate-900">{c.title}</p>
                      </td>
                      <td className="px-4 py-3"><CategoryBadge category={c.category} /></td>
                      <td className="px-4 py-3"><PriorityBadge priority={c.priority} /></td>
                      <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                      <td className="px-4 py-3 text-xs text-slate-600">{c.assignedDepartment?.name || 'Unassigned'}</td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/complaints/${c._id}`}
                          className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-900 hover:text-white transition-colors"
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
        </div>
      )}
    </DashboardLayout>
  );
}
