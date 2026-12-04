import React, { useEffect, useState } from 'react';
import { BrainCircuit, CheckCircle2, Cpu, MapPin, Sparkles } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../../api/client';
import DashboardLayout from '../../components/layout/DashboardLayout';
import CivicMap from '../../components/common/CivicMap';

export default function AdminAnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/analytics/dashboard'), api.get('/complaints?limit=100')])
      .then(([aRes, cRes]) => {
        setAnalytics(aRes.data);
        setComplaints(cRes.data.complaints || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const model = analytics?.aiModelInfo || {};
  const insights = analytics?.aiInsights || {};

  return (
    <DashboardLayout
      title="AI Engine & Geospatial Analytics"
      subtitle="Model cross-validation metrics, urban issue hotspots, and resolution efficiency"
    >
      {loading ? (
        <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
      ) : (
        <div className="space-y-6">
          {/* AI Model Metrics Card */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-slate-900 p-6 text-white shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BrainCircuit className="h-5 w-5 text-teal-400" />
                  <h3 className="text-base font-bold">NLP Classification Pipeline Health</h3>
                </div>
                <span className="rounded-full bg-teal-500/20 px-3 py-0.5 text-xs font-semibold text-teal-300">
                  {model.online ? 'FastAPI Online' : 'Fallback Mode'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="rounded-xl bg-slate-800 p-3">
                  <p className="text-[11px] text-slate-400">5-Fold CV Accuracy</p>
                  <p className="mt-1 text-xl font-extrabold text-teal-400">
                    {model.categoryClassifier?.cvAccuracy
                      ? `${Math.round(model.categoryClassifier.cvAccuracy * 100)}%`
                      : 'N/A'}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-800 p-3">
                  <p className="text-[11px] text-slate-400">Macro F1-Score</p>
                  <p className="mt-1 text-xl font-extrabold text-white">
                    {model.categoryClassifier?.cvMacroF1
                      ? `${Math.round(model.categoryClassifier.cvMacroF1 * 100)}%`
                      : 'N/A'}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-800 p-3">
                  <p className="text-[11px] text-slate-400">Training Samples</p>
                  <p className="mt-1 text-xl font-extrabold text-white">{model.datasetSamples || '-'}</p>
                </div>
                <div className="rounded-xl bg-slate-800 p-3">
                  <p className="text-[11px] text-slate-400">TF-IDF Features</p>
                  <p className="mt-1 text-xl font-extrabold text-white">{model.vocabularySize || '-'}</p>
                </div>
              </div>

              <p className="text-xs text-slate-300 flex items-center gap-2">
                <Cpu className="h-4 w-4 text-teal-400 shrink-0" />
                Algorithm: {model.categoryClassifier?.algorithm || 'TF-IDF + LogisticRegression'}
              </p>
            </div>

            {/* Automated AI Recommendations */}
            <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-teal-600" />
                Automated Civic Insights & Hotspots
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {(insights.recommendations || []).map((rec, i) => (
                  <li key={i} className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 border border-slate-200/80">
                    <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
              {insights.hotspots?.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {insights.hotspots.map((h) => (
                    <span key={h.area} className="rounded-lg bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 border border-teal-200">
                      {h.area}: {h.count} issues
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Priority Distribution & City Hotspot Map */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold text-slate-900 mb-3">Priority Breakdown</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.priorityDistribution || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="value" name="Complaints" fill="#0d9488" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-teal-600" />
                City-Wide Civic Issue Hotspot Map
              </h3>
              <CivicMap complaints={complaints} height="280px" />
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
