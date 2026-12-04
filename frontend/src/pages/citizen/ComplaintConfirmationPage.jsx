import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowRight, Building2, CheckCircle2, FilePlus2, Sparkles } from 'lucide-react';
import api from '../../api/client';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { CategoryBadge, PriorityBadge, StatusBadge } from '../../components/common/Badges';

export default function ComplaintConfirmationPage() {
  const { id } = useParams();
  const location = useLocation();
  const [complaint, setComplaint] = useState(location.state?.complaint || null);
  const [loading, setLoading] = useState(!location.state?.complaint);

  useEffect(() => {
    if (!complaint && id) {
      api
        .get(`/complaints/${id}`)
        .then((res) => setComplaint(res.data.complaint))
        .finally(() => setLoading(false));
    }
  }, [id, complaint]);

  return (
    <DashboardLayout title="Submission Confirmed" subtitle="Your civic issue has been registered and analyzed by CivicAI">
      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200 max-w-2xl mx-auto" />
      ) : !complaint ? (
        <div className="max-w-xl mx-auto rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">Complaint confirmation record could not be loaded.</p>
          <Link to="/citizen" className="mt-4 inline-block text-sm font-semibold text-teal-700">
            Return to Dashboard
          </Link>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-9 w-9" />
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-teal-600">Complaint Registered Successfully</p>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900">{complaint.complaintId}</h2>
            <p className="mt-2 text-sm text-slate-600">{complaint.title}</p>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 text-left space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <Sparkles className="h-4 w-4 text-teal-600" />
              AI Triage Summary
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-slate-500 mb-1">Predicted Category</p>
                <CategoryBadge category={complaint.category} />
                <p className="mt-1 text-[11px] text-slate-500">
                  {Math.round((complaint.aiMetadata?.confidence || 0) * 100)}% NLP confidence
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Assigned Priority</p>
                <PriorityBadge priority={complaint.priority} />
                <p className="mt-1 text-[11px] text-slate-500">
                  Score: {complaint.aiMetadata?.priorityScore || '-'}/100
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Current Status</p>
                <StatusBadge status={complaint.status} />
              </div>
            </div>

            {complaint.aiMetadata?.recommendedDepartment?.name && (
              <div className="flex items-center gap-2 rounded-xl bg-white p-3 border border-slate-200 text-xs text-slate-700">
                <Building2 className="h-4 w-4 text-teal-600 shrink-0" />
                <span>
                  Recommended Department: <b>{complaint.aiMetadata.recommendedDepartment.name}</b>
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to={`/complaints/${complaint._id}`}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
            >
              Track Complaint Status
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/citizen/report"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <FilePlus2 className="h-4 w-4" />
              Report Another Issue
            </Link>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
