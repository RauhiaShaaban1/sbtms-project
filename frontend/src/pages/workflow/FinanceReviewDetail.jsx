import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  MdArrowBack, MdCheckCircle, MdCancel, MdCallSplit,
  MdAttachFile, MdPerson, MdCalendarToday, MdMonetizationOn,
} from 'react-icons/md'
import toast from 'react-hot-toast'
import { workflowService } from '../../services'
import StatusBadge from '../../components/common/StatusBadge'
import StatusTimeline from '../../components/common/StatusTimeline'
import RequestLetterSection from '../../components/common/RequestLetterSection'

const formatCurrency = (n) => n != null ? `TZS ${Number(n).toLocaleString()}` : '—'
const formatDate     = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

export default function FinanceReviewDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [req, setReq] = useState(null)
  const [loading, setLoading] = useState(true)
  const [action, setAction] = useState(null) // 'approve' | 'partial' | 'reject'
  const [approvedAmount, setApprovedAmount] = useState('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    workflowService.getRequest(id)
      .then(res => { setReq(res.data) })
      .catch(() => { toast.error('Failed to load request.'); navigate(-1) })
      .finally(() => setLoading(false))
  }, [id])

  const canReview = req?.status === 'pending_budget'

  const handleAction = async () => {
    if (!action) return
    if (['approve', 'partial'].includes(action) && (!approvedAmount || Number(approvedAmount) <= 0)) {
      toast.error('Please enter a valid approved amount.')
      return
    }
    if (action === 'reject' && !comment.trim()) {
      toast.error('A rejection reason is required.')
      return
    }
    setSubmitting(true)
    try {
      await workflowService.financeReview(id, {
        action,
        approved_amount: action !== 'reject' ? approvedAmount : undefined,
        comment,
      })
      const msgs = {
        approve: 'Budget fully allocated. Activity is now funded.',
        partial: 'Budget partially approved. Committee Member has been notified.',
        reject: 'Budget request rejected. Committee Member has been notified.',
      }
      toast.success(msgs[action])
      navigate('/workflow/finance/queue')
    } catch (err) {
      const errors = err.response?.data
      if (errors && typeof errors === 'object') {
        toast.error(Object.values(errors).flat().join(' '))
      } else {
        toast.error('Action failed. Please try again.')
      }
    } finally { setSubmitting(false) }
  }

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary-500 border-t-transparent" />
    </div>
  )
  if (!req) return null

  const requestedAmt = Number(req.estimated_budget)
  const enteredAmt   = Number(approvedAmount)
  const isPartial    = action === 'partial' || (action === 'approve' && enteredAmt < requestedAmt && enteredAmt > 0)

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-slate-500 hover:text-primary-600 mb-2">
            <MdArrowBack /> Back to Queue
          </button>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{req.title}</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Submitted by <span className="font-semibold text-slate-600 dark:text-slate-300">{req.submitted_by?.full_name}</span>
          </p>
        </div>
        <StatusBadge status={req.status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main */}
        <div className="lg:col-span-2 space-y-4">
          {/* Budget Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Metric icon={MdMonetizationOn} label="Requested Amount" value={formatCurrency(req.estimated_budget)} highlight />
            {req.approved_amount && (
              <Metric icon={MdCheckCircle} label="Approved Amount" value={formatCurrency(req.approved_amount)} green />
            )}
            <Metric icon={MdCalendarToday} label="Expected Date" value={formatDate(req.expected_date)} />
          </div>

          {/* Details */}
          <div className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 p-5 space-y-4 shadow-sm">
            <Section label="Purpose" text={req.purpose} />
            <Section label="Description" text={req.description} />
            <Section label="Justification" text={req.justification} />

            {/* Budget Breakdowns table */}
            {req.budget && req.budget.items && req.budget.items.length > 0 && (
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
                      {req.budget.items.map(item => (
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
                      <span className="font-semibold font-mono">{formatCurrency(req.budget.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>Contingency ({req.budget.contingency_percent}%)</span>
                      <span className="font-semibold font-mono">{formatCurrency(req.budget.contingency_amount)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-slate-800 dark:text-white pt-1.5 border-t border-dashed border-slate-200 dark:border-dark-700">
                      <span>Grand Total</span>
                      <span className="font-mono text-primary-600 dark:text-primary-400">{formatCurrency(req.budget.grand_total)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {req.hod_comment && (
              <div className="bg-slate-50 dark:bg-dark-750 rounded-xl p-3">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">HOD Comment</p>
                <p className="text-sm text-slate-700 dark:text-slate-300">{req.hod_comment}</p>
              </div>
            )}
          </div>

          {/* Supporting Documents */}
          <RequestLetterSection request={req} />

          {/* Finance Action Panel */}
          {canReview && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 p-5 space-y-4 shadow-sm"
            >
              <h2 className="font-semibold text-slate-800 dark:text-white">Budget Decision</h2>

              {/* Action Selector */}
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => setAction('approve')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all
                    ${action === 'approve'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400'
                      : 'border-slate-200 dark:border-dark-600 text-slate-600 dark:text-dark-300 hover:border-emerald-300'}`}
                >
                  <MdCheckCircle className="text-lg" /> Approve Full Amount
                </button>
                <button
                  onClick={() => setAction('partial')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all
                    ${action === 'partial'
                      ? 'border-teal-500 bg-teal-50 text-teal-700 dark:bg-teal-900/20 dark:text-teal-400'
                      : 'border-slate-200 dark:border-dark-600 text-slate-600 dark:text-dark-300 hover:border-teal-300'}`}
                >
                  <MdCallSplit className="text-lg" /> Partial Approval
                </button>
                <button
                  onClick={() => setAction('reject')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all
                    ${action === 'reject'
                      ? 'border-red-500 bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400'
                      : 'border-slate-200 dark:border-dark-600 text-slate-600 dark:text-dark-300 hover:border-red-300'}`}
                >
                  <MdCancel className="text-lg" /> Reject
                </button>
              </div>

              {action && action !== 'reject' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Approved Amount (TZS) <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min="1"
                      max={action === 'approve' ? requestedAmt : undefined}
                      step="0.01"
                      value={approvedAmount}
                      onChange={e => setApprovedAmount(e.target.value)}
                      placeholder={action === 'approve' ? String(requestedAmt) : '0.00'}
                      className="input-field flex-1"
                    />
                    {action === 'approve' && (
                      <button
                        onClick={() => setApprovedAmount(String(requestedAmt))}
                        className="btn-ghost text-sm whitespace-nowrap"
                      >
                        Fill Full Amount
                      </button>
                    )}
                  </div>
                  {enteredAmt > 0 && enteredAmt < requestedAmt && (
                    <p className="text-xs text-amber-600 mt-1">
                      ⚠ Entering less than the requested amount will mark this as a partial approval.
                    </p>
                  )}
                </motion.div>
              )}

              {action && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Comment {action === 'reject' && <span className="text-red-500">*</span>}
                    {action !== 'reject' && <span className="text-slate-400 font-normal">(optional)</span>}
                  </label>
                  <textarea
                    rows={3}
                    value={comment}
                    onChange={e => setComment(e.target.value)}
                    placeholder={action === 'reject' ? 'Provide the reason for rejecting this budget request…' : 'Additional notes…'}
                    className="input-field resize-none"
                  />
                </div>
              )}

              {action && (
                <div className="flex items-center justify-end gap-3">
                  <button onClick={() => { setAction(null); setApprovedAmount(''); setComment('') }} className="btn-ghost text-sm">Cancel</button>
                  <button
                    onClick={handleAction}
                    disabled={submitting}
                    className={`btn-primary text-sm flex items-center gap-2 ${action === 'reject' ? '!bg-red-600 hover:!bg-red-700' : ''}`}
                  >
                    {submitting ? 'Processing…' : (
                      action === 'approve' ? 'Confirm Budget Allocation' :
                      action === 'partial' ? 'Confirm Partial Approval' :
                      'Confirm Rejection'
                    )}
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </div>

        {/* Sidebar */}
        <div>
          <div className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 p-5 shadow-sm">
            <h2 className="font-semibold text-slate-800 dark:text-white text-sm uppercase tracking-wider mb-3">Progress</h2>
            <StatusTimeline status={req.status} />
          </div>
        </div>
      </div>
    </div>
  )
}

function Metric({ icon: Icon, label, value, highlight, green }) {
  return (
    <div className="bg-white dark:bg-dark-800 rounded-xl border border-slate-100 dark:border-dark-700 p-3 shadow-sm">
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className="text-slate-400 text-sm" />
        <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">{label}</p>
      </div>
      <p className={`text-sm font-bold ${green ? 'text-emerald-600 dark:text-emerald-400' : highlight ? 'text-primary-600 dark:text-primary-400' : 'text-slate-800 dark:text-white'}`}>
        {value}
      </p>
    </div>
  )
}

function Section({ label, text }) {
  return (
    <div>
      <p className="text-xs font-semibold text-slate-500 dark:text-dark-400 uppercase tracking-wider mb-1">{label}</p>
      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{text}</p>
    </div>
  )
}
