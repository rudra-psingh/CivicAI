import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BrainCircuit,
  Building2,
  CheckCircle2,
  CopyCheck,
  MapPin,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import api from '../api/client';
import CivicMap from '../components/common/CivicMap';
import { CategoryBadge, PriorityBadge, SampleDataBadge, StatusBadge } from '../components/common/Badges';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user } = useAuth();
  const [mapIssues, setMapIssues] = useState([]);

  useEffect(() => {
    api
      .get('/complaints/public-map')
      .then((res) => setMapIssues(res.data.complaints || []))
      .catch(() => {});
  }, []);

  const roleHome =
    user?.role === 'admin' ? '/admin' : user?.role === 'officer' ? '/officer' : '/citizen';

  const sampleCount = mapIssues.filter((i) => i.isSampleData).length;
  const liveCount = mapIssues.length - sampleCount;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-teal-400 shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">CivicAI</span>
              <span className="ml-2 hidden sm:inline-block rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700">
                Smart City Governance
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to={roleHome}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors"
                >
                  Report an Issue
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(20,184,166,0.18),_transparent_50%)]" />
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20 relative">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-3.5 py-1 text-xs font-semibold text-teal-300">
                <Sparkles className="h-3.5 w-3.5" />
                AI-Powered Smart Civic Issue Reporting & Resolution
              </div>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl leading-tight">
                Faster Civic Resolution with{' '}
                <span className="text-teal-400">Explainable NLP & Geospatial AI</span>
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed">
                Citizens report potholes, garbage, water leaks, streetlights, and drainage hazards in seconds.
                CivicAI automatically classifies complaints, predicts severity priority, detects nearby duplicates,
                and routes work to municipal field departments.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to={user ? roleHome : '/register'}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg hover:bg-teal-400 transition-all"
                >
                  {user ? 'Go to My Portal' : 'Citizen Register & Report'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-all"
                >
                  Command Center & Officer Login
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-slate-800 pt-6">
                <div>
                  <p className="text-2xl font-bold text-white">{mapIssues.length}</p>
                  <p className="text-xs text-slate-400">
                    Tracked Issues ({liveCount} live, {sampleCount} demo)
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-teal-400">6 Depts</p>
                  <p className="text-xs text-slate-400">Automated SLA Routing</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">TF-IDF + CV</p>
                  <p className="text-xs text-slate-400">Real Scikit-learn Pipeline</p>
                </div>
              </div>
            </div>

            {/* Live Map Preview Card */}
            <div className="rounded-2xl border border-slate-700/80 bg-slate-800/60 p-4 shadow-2xl backdrop-blur">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <MapPin className="h-4 w-4 text-teal-400" />
                  Live Municipal Civic Issue Map
                </div>
                <span className="rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-teal-300">
                  OpenStreetMap + Leaflet
                </span>
              </div>
              <CivicMap complaints={mapIssues} height="340px" />
            </div>
          </div>
        </div>
      </section>

      {/* 4-Stage AI Pipeline */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-wider text-teal-600">Intelligent Architecture</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            End-to-End AI Complaint Intelligence
          </h2>
          <p className="mt-3 text-sm text-slate-600">
            Every submitted complaint passes through our Python FastAPI + Scikit-learn microservice before entering municipal workflows.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: BrainCircuit,
              title: '1. NLP Classification',
              desc: 'TF-IDF (1,2-gram) + Logistic Regression predicts issue category with calibrated confidence & explainable keywords.',
            },
            {
              icon: Zap,
              title: '2. Priority Prediction',
              desc: 'Hybrid ML urgency classifier + configurable safety hazard rules (schools, hospitals, live wires, open manholes).',
            },
            {
              icon: CopyCheck,
              title: '3. Duplicate Detection',
              desc: 'Cosine text similarity + Haversine geospatial proximity flags redundant complaints within 500m.',
            },
            {
              icon: Building2,
              title: '4. Smart Dept Routing',
              desc: 'Recommends the responsible municipal department & SLA, then tracks progress through verified resolution proof.',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{card.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{card.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Public Feed */}
      <section className="border-t border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Recent Civic Reports</h2>
              <p className="text-sm text-slate-500">
                Sample demonstration records are clearly tagged separately from live citizen submissions.
              </p>
            </div>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
            >
              Sign in to submit or manage
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {mapIssues.slice(0, 6).map((item) => (
              <div key={item._id} className="rounded-2xl border border-slate-200 p-4 hover:border-teal-300 transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-teal-700">{item.complaintId}</span>
                  <SampleDataBadge isSample={item.isSampleData} />
                </div>
                <h3 className="mt-2 font-semibold text-slate-900 line-clamp-1">{item.title}</h3>
                <p className="mt-1 text-xs text-slate-500 line-clamp-1">{item.location?.address}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <CategoryBadge category={item.category} />
                  <PriorityBadge priority={item.priority} />
                  <StatusBadge status={item.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-slate-900 py-8 text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-xs">
          <div className="flex items-center gap-2 text-white font-semibold">
            <CheckCircle2 className="h-4 w-4 text-teal-400" />
            CivicAI — B.Tech CSE Capstone Project
          </div>
          <p>Built with React, Vite, Tailwind, Node.js, Express, MongoDB, Python FastAPI & Scikit-learn</p>
        </div>
      </footer>
    </div>
  );
}
