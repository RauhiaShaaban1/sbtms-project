import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  MdArrowBack, MdCheckCircle, MdCancel, MdPerson, MdCalendarToday,
  MdAttachMoney, MdDescription, MdSend,
} from 'react-icons/md'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { workflowService } from '../../services'
import StatusBadge from '../../components/common/StatusBadge'

const fmtCur  = (n) => n != null ? `TZS ${Number(n).toLocaleString()}` : '—'
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

export default function AdminReviewDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [request, setRequest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [action, setAction] = useState(null) // 'forward_to_hod' | 'reject'
  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  useEffect(() => {
    workflowService.getRequest(id).then(r => {
      setRequest(r.data); setLoading(false)
    }).catch(() => { toast.error('Failed to load request.'); setLoading(false) })
  }, [id])

  const onSubmit = async (data) => {
    if (!action) return
    setSubmitting(true)
    try {
      await workflowService.adminReview(id, { action, comment: data.comment || '' })
      toast.success(action === 'forward_to_hod' ? 'Forwarded to HOD successfully!' : 'Request rejected.')
      navigate('/workflow/admin/queue')
    } catch (err) {
      const msg = err.response?.data
      toast.error(typeof msg === 'object' ? Object.values(msg).flat().join(' ') : 'Action failed.')
    } finally { setSubmitting(false) }
  }

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent" /></div>
  if (!request) return <div className="text-center py-20 text-slate-400">Request not found.</div>

  const canReview = request.status === 'submitted'

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/workflow/admin/queue" className="btn-ghost text-sm flex items-center gap-1">
          <MdArrowBack /> Back
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Admin Review: #{request.id}</h1>
        </div>
        <StatusBadge status={request.status} />
      </div>

      {/* Request Details */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card space-y-4">
        <h2 className="font-semibold text-slate-800 dark:text-white text-lg">{request.title}</h2>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-2 text-slate-600">
            <MdPerson className="text-primary-500" />
            <span>{request.submitted_by?.full_name} ({request.submitted_by?.role?.replace(/_/g, ' ')})</span>
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <MdCalendarToday className="text-primary-500" />
            <span>Expected: {fmtDate(request.expected_date)}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <MdAttachMoney className="text-primary-500" />
            <span className="font-semibold">{fmtCur(request.estimated_budget)}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <MdDescription className="text-primary-500" />
            <span>Submitted: {fmtDate(request.created_at)}</span>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">Purpose</p>
          <p className="text-sm text-slate-700 dark:text-slate-300">{request.purpose}</p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">Description</p>
          <p className="text-sm text-slate-700 dark:text-slate-300">{request.description}</p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">Justification</p>
          <p className="text-sm text-slate-700 dark:text-slate-300">{request.justification}</p>
        </div>

        {/* Budget Breakdowns table */}
        {request.budget && request.budget.items && request.budget.items.length > 0 && (
          <div className="pt-4 border-t border-slate-100 dark:border-dark-700 space-y-3">
            <h3 className="font-semibold text-slate-800 dark:text-white text-sm uppercase tracking-wider">Detailed Budget Items</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-150 dark:border-dark-700 bg-slate-50/50 dark:bg-dark-850/50">
                    <th className="p-2 text-xs font-bold text-slate-500 uppercase">Category</th>
                    <th className="p-2 text-xs font-bold text-slate-500 uppercase">Description</th>
                    <th className="p-2 text-xs font-bold text-slate-500 uppercase">Unit</th>
                    <th className="p-2 text-xs font-bold text-slate-500 uppercase text-right">Qty</th>
                    <th className="p-2 text-xs font-bold text-slate-500 uppercase text-right">Unit Cost</th>
                    <th className="p-2 text-xs font-bold text-slate-500 uppercase text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {request.budget.items.map(item => (
                    <tr key={item.id} className="border-b border-slate-100 dark:border-dark-750/50">
                      <td className="p-2 text-xs font-medium text-slate-700 dark:text-slate-300">{item.category_display}</td>
                      <td className="p-2 text-xs text-slate-650 dark:text-slate-400">{item.description}</td>
                      <td className="p-2 text-xs text-slate-500">{item.unit}</td>
                      <td className="p-2 text-xs text-slate-650 dark:text-slate-400 text-right font-mono">{Number(item.quantity).toLocaleString()}</td>
                      <td className="p-2 text-xs text-slate-650 dark:text-slate-400 text-right font-mono">{Number(item.unit_cost).toLocaleString()}</td>
                      <td className="p-2 text-xs text-slate-800 dark:text-slate-200 text-right font-bold font-mono">{Number(item.total_cost).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2 text-xs">
              <div className="w-full sm:w-64 space-y-1.5">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span className="font-semibold font-mono">{fmtCur(request.budget.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Contingency ({request.budget.contingency_percent}%)</span>
                  <span className="font-semibold font-mono">{fmtCur(request.budget.contingency_amount)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-800 dark:text-white pt-1.5 border-t border-dashed border-slate-200 dark:border-dark-700">
                  <span>Grand Total</span>
                  <span className="font-mono text-primary-600 dark:text-primary-400">{fmtCur(request.budget.grand_total)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {request.request_letter && (
          <a href={request.request_letter} target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-2 text-primary-600 text-sm hover:underline">
            📄 View Request Letter
          </a>
        )}
      </motion.div>

      {/* Admin Review Action */}
      {canReview && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card">
          <h3 className="font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
            <MdSend className="text-primary-500" /> Admin Decision
          </h3>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="label">Comment / Notes (required when rejecting)</label>
              <textarea {...register('comment')} rows={3} className="input-field resize-none"
                placeholder="Add a comment or reason..." />
              {errors.comment && <p className="text-red-500 text-xs mt-1">{errors.comment.message}</p>}
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={submitting}
                onClick={() => setAction('forward_to_hod')}
                className="flex-1 btn-primary flex items-center justify-center gap-2">
                <MdCheckCircle /> {submitting && action === 'forward_to_hod' ? 'Forwarding…' : 'Forward to HOD'}
              </button>
              <button type="submit" disabled={submitting}
                onClick={() => setAction('reject')}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-xl font-medium transition-colors flex items-center justify-center gap-2">
                <MdCancel /> {submitting && action === 'reject' ? 'Rejecting…' : 'Reject'}
              </button>
            </div>
          </form>
        </motion.div>
      )}
    </div>
  )
}
