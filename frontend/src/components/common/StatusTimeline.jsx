import React from 'react';
import { CheckCircle2, Clock, Search, UserCheck, Wrench, XCircle } from 'lucide-react';

const STEP_META = {
  Submitted: { icon: Clock, color: 'bg-slate-600 text-white' },
  'Under Review': { icon: Search, color: 'bg-indigo-600 text-white' },
  Assigned: { icon: UserCheck, color: 'bg-blue-600 text-white' },
  'In Progress': { icon: Wrench, color: 'bg-amber-500 text-white' },
  Resolved: { icon: CheckCircle2, color: 'bg-emerald-600 text-white' },
  Rejected: { icon: XCircle, color: 'bg-rose-600 text-white' },
};

export default function StatusTimeline({ history = [], currentStatus }) {
  const lifecycle = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved'];

  return (
    <div className="space-y-6">
      {/* Progress step bar */}
      {currentStatus !== 'Rejected' && (
        <div className="flex items-center justify-between gap-1 rounded-xl bg-slate-50 p-3 border border-slate-200/80 overflow-x-auto">
          {lifecycle.map((step, idx) => {
            const currentIdx = lifecycle.indexOf(currentStatus);
            const completed = currentIdx >= idx;
            const active = currentIdx === idx;
            return (
              <div key={step} className="flex flex-1 items-center min-w-[85px]">
                <div className="flex flex-col items-center w-full">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                      completed
                        ? active
                          ? 'bg-teal-600 text-white ring-4 ring-teal-100'
                          : 'bg-slate-900 text-white'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <span
                    className={`mt-1.5 text-[11px] font-medium text-center ${
                      completed ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    {step}
                  </span>
                </div>
                {idx < lifecycle.length - 1 && (
                  <div className={`h-0.5 flex-1 mx-1 ${currentIdx > idx ? 'bg-slate-900' : 'bg-slate-200'}`} />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Chronological event feed */}
      {history.length === 0 ? (
        <p className="text-sm text-slate-500 py-4 text-center">No status history entries recorded yet.</p>
      ) : (
        <ol className="relative border-l-2 border-slate-200 ml-3.5 space-y-5">
          {history.map((item, idx) => {
            const meta = STEP_META[item.status] || STEP_META.Submitted;
            const Icon = meta.icon;
            return (
              <li key={item._id || idx} className="ml-6">
                <span
                  className={`absolute -left-3.5 flex h-7 w-7 items-center justify-center rounded-full ring-4 ring-white ${meta.color}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{item.status}</span>
                    <span className="text-xs text-slate-500">
                      {new Date(item.timestamp).toLocaleString()}
                    </span>
                  </div>
                  {item.remarks && <p className="mt-1.5 text-sm text-slate-600">{item.remarks}</p>}
                  <p className="mt-2 text-xs text-slate-400">
                    Updated by <span className="font-medium text-slate-600">{item.updatedByName || 'System'}</span>{' '}
                    ({item.updatedByRole})
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
