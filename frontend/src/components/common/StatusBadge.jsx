const STATUS_CONFIG = {
  // New SUZA workflow statuses
  draft:                      { label: 'Draft',                      color: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',        dot: 'bg-slate-400' },
  submitted:                  { label: 'Submitted',                  color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',          dot: 'bg-blue-500' },
  under_admin_review:         { label: 'Under Admin Review',         color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',  dot: 'bg-indigo-500' },
  sent_to_hod:                { label: 'Sent to HOD',               color: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',  dot: 'bg-violet-500' },
  approved_by_hod:            { label: 'Approved by HOD',           color: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',       dot: 'bg-green-500' },
  sent_to_ermax:              { label: 'Sent to ERMAX',             color: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300',          dot: 'bg-cyan-500' },
  ermax_processing:           { label: 'ERMAX Processing',          color: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',              dot: 'bg-sky-500' },
  returned_from_ermax:        { label: 'Returned from ERMAX',       color: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',          dot: 'bg-teal-500' },
  payment_request_generated:  { label: 'Payment Request Generated', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300', dot: 'bg-emerald-500' },
  ready_for_payment:          { label: 'Ready for Payment',         color: 'bg-lime-100 text-lime-700 dark:bg-lime-900/40 dark:text-lime-300',          dot: 'bg-lime-500' },
  completed:                  { label: 'Completed',                 color: 'bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-200',          dot: 'bg-slate-500' },
  // Rejection statuses
  rejected_by_admin:          { label: 'Rejected by Admin',         color: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',              dot: 'bg-red-500' },
  rejected_by_hod:            { label: 'Rejected by HOD',           color: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',          dot: 'bg-rose-500' },
  rejected_by_ermax:          { label: 'Rejected by ERMAX',         color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',  dot: 'bg-orange-500' },
  // Legacy FundRequest statuses (kept for backward compat)
  pending:                    { label: 'Pending',                   color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',   dot: 'bg-yellow-500' },
  approved:                   { label: 'Approved',                  color: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',       dot: 'bg-green-500' },
  rejected:                   { label: 'Rejected',                  color: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',               dot: 'bg-red-500' },
  // Activity statuses
  pending_approval:           { label: 'Pending Approval',          color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',   dot: 'bg-yellow-500' },
  returned:                   { label: 'Returned',                  color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',       dot: 'bg-amber-500' },
  cancelled:                  { label: 'Cancelled',                 color: 'bg-slate-100 text-slate-500',                                                dot: 'bg-slate-400' },
}

export default function StatusBadge({ status, className = '' }) {
  const cfg = STATUS_CONFIG[status] || {
    label: status?.replace(/_/g, ' ') || 'Unknown',
    color: 'bg-gray-100 text-gray-600',
    dot: 'bg-gray-400',
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.color} ${className}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot} flex-shrink-0`} />
      {cfg.label}
    </span>
  )
}
