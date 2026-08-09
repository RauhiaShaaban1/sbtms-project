export default function Badge({ status }) {
  const map = {
    pending:   'badge-pending',
    approved:  'badge-approved',
    rejected:  'badge-rejected',
    active:    'badge-active',
    submitted: 'badge-pending',
    pending_approval: 'badge-pending',
    returned:  'badge-pending',
    completed: 'badge-completed',
    draft:     'badge-draft',
    cancelled: 'badge-rejected',
  }
  return (
    <span className={map[status] || 'badge-pending'}>
      {status?.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}
    </span>
  )
}
