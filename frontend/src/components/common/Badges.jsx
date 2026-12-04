import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Construction,
  Droplets,
  Lightbulb,
  Search,
  Trash2,
  UserCheck,
  Waves,
  Wrench,
  XCircle,
} from 'lucide-react';

const STATUS_STYLES = {
  Submitted: 'bg-slate-100 text-slate-700 border-slate-200',
  'Under Review': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Assigned: 'bg-blue-50 text-blue-700 border-blue-200',
  'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

const STATUS_ICONS = {
  Submitted: Clock,
  'Under Review': Search,
  Assigned: UserCheck,
  'In Progress': Wrench,
  Resolved: CheckCircle2,
  Rejected: XCircle,
};

const PRIORITY_STYLES = {
  High: 'bg-rose-50 text-rose-700 border-rose-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Low: 'bg-teal-50 text-teal-700 border-teal-200',
};

const CATEGORY_ICONS = {
  'Road Damage': Construction,
  Garbage: Trash2,
  'Water Leakage': Droplets,
  Streetlight: Lightbulb,
  Drainage: Waves,
  'Public Infrastructure': AlertTriangle,
};

export function StatusBadge({ status }) {
  const Icon = STATUS_ICONS[status] || Clock;
  const cls = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      <Icon className="h-3.5 w-3.5" />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const cls = PRIORITY_STYLES[priority] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          priority === 'High' ? 'bg-rose-600' : priority === 'Medium' ? 'bg-amber-500' : 'bg-teal-600'
        }`}
      />
      {priority}
    </span>
  );
}

export function CategoryBadge({ category }) {
  const Icon = CATEGORY_ICONS[category] || AlertTriangle;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
      <Icon className="h-3.5 w-3.5 text-teal-700" />
      {category}
    </span>
  );
}

export function SampleDataBadge({ isSample }) {
  if (!isSample) {
    return (
      <span className="inline-flex items-center rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700 ring-1 ring-inset ring-teal-600/20">
        Live Report
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-inset ring-slate-300">
      Demo Seed
    </span>
  );
}
