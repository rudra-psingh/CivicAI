import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CopyCheck, MapPin, XCircle } from 'lucide-react';
import api from '../../api/client';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { CategoryBadge, PriorityBadge, StatusBadge } from '../../components/common/Badges';

export default function AdminDuplicatesPage() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const res = await api.get('/complaints/duplicates/alerts');
      setAlerts(res.data.alerts || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const handleAction = async (id, action, refCode = '') => {
    setBusyId(id);
    try {
      await api.patch(`/complaints/${id}/duplicate`, {
        action,
        referenceComplaintId: refCode,
      });
      await loadAlerts();
    } finally {
      setBusyId('');
    }
  };

  return (
    <DashboardLayout
      title="AI Duplicate Complaint Monitor"
      subtitle="Inspect TF-IDF cosine similarity and GPS proximity alerts to prevent redundant field dispatches"
    >
      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      ) : alerts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
          <h3 className="mt-3 text-base font-bold text-slate-900">All clear — no pending duplicate alerts</h3>
          <p className="mt-1 text-sm text-slate-500">
            New citizen complaints that match existing issues within 500m will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {alerts.map((item) => {
            const topMatch = item.possibleDuplicates?.[0];
            return (
              <div key={item._id} className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CopyCheck className="h-5 w-5 text-amber-600" />
                    <span className="text-sm font-extrabold text-slate-900">{item.complaintId}</span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                      {item.duplicateStatus === 'confirmed_duplicate' ? 'Confirmed Duplicate' : 'AI Flagged Match'}
                    </span>
                  </div>
                  <StatusBadge status={item.status} />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Incoming Report</p>
                    <h4 className="mt-1 font-bold text-slate-900">{item.title}</h4>
                    <p className="mt-1 text-xs text-slate-600">{item.description}</p>
                    <p className="mt-2 text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-teal-600" /> {item.location?.address}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <CategoryBadge category={item.category} />
                      <PriorityBadge priority={item.priority} />
                    </div>
                  </div>

                  {topMatch && (
                    <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                          Matched Existing Complaint ({topMatch.complaintId})
                        </p>
                        <span className="rounded-md bg-teal-600 px-2 py-0.5 text-xs font-bold text-white">
                          {Math.round((topMatch.similarityScore || 0) * 100)}% Composite Score
                        </span>
                      </div>
                      <h4 className="mt-1 font-bold text-slate-900">{topMatch.title}</h4>
                      <p className="mt-2 text-xs text-slate-700">
                        <b>AI Detection Signal:</b> {topMatch.reason}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        Text Cosine Similarity: <b>{Math.round((topMatch.textSimilarity || 0) * 100)}%</b>
                        {topMatch.distanceMeters !== null && (
                          <> &bull; Distance: <b>{topMatch.distanceMeters}m</b></>
                        )}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">Existing Status: <b>{topMatch.status}</b></p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <Link to={`/complaints/${item._id}`} className="text-xs font-semibold text-slate-700 hover:text-teal-700">
                    Inspect Full Complaint →
                  </Link>
                  {item.duplicateStatus === 'flagged' && (
                    <div className="flex gap-2">
                      <button
                        disabled={busyId === item._id}
                        onClick={() => handleAction(item._id, 'dismiss')}
                        className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Dismiss Flag (Keep Separate)
                      </button>
                      <button
                        disabled={busyId === item._id}
                        onClick={() => handleAction(item._id, 'confirm_duplicate', topMatch?.complaintId)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Confirm Duplicate & Close
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
