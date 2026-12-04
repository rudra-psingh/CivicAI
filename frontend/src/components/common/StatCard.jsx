import React from 'react';

export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'teal', onClick }) {
  const accentMap = {
    teal: 'bg-teal-50 text-teal-700 ring-teal-600/15',
    navy: 'bg-slate-100 text-slate-800 ring-slate-500/15',
    blue: 'bg-blue-50 text-blue-700 ring-blue-600/15',
    amber: 'bg-amber-50 text-amber-700 ring-amber-600/15',
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
    rose: 'bg-rose-50 text-rose-700 ring-rose-600/15',
  };

  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:shadow-md ${
        onClick ? 'cursor-pointer hover:border-teal-300' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
          {subtitle && <p className="mt-1.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${accentMap[accent] || accentMap.teal}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
