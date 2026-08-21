import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  MdArrowBack, MdCheckCircle, MdCancel, MdReplay,
  MdAttachFile, MdPerson, MdCalendarToday, MdMonetizationOn,
} from 'react-icons/md'
import toast from 'react-hot-toast'
import { workflowService } from '../../services'
import StatusBadge from '../../components/common/StatusBadge'
import StatusTimeline from '../../components/common/StatusTimeline'
import RequestLetterSection from '../../components/common/RequestLetterSection'

const formatDate     = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
const formatCurrency = (n) => n != null ? `TZS ${Number(n).toLocaleString()}` : '—'

export default function HODReviewDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [req, setReq] = useState(null)
  const [loading, setLoading] = useState(true)
  const [action, setAction] = useState(null) // 'approve' | 'reject'
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const load = async () => {
    try {
      const res = await workflowService.getRequest(id)
      setReq(res.data)
    } catch {
      toast.error('Failed to load request.')
      navigate(-1)
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [id])

  const canReview = req && req.status === 'sent_to_hod'

  const handleSubmitAction = async () => {
    if (!action) return
    if (['reject', 'return'].includes(action) && !comment.trim()) {
      toast.error('A comment is required when rejecting or returning a request.')
      return
    }
    setSubmitting(true)
    try {
      await workflowService.hodReview(id, { action, comment })
      const msgs = {
        approve: 'Request approved and returned to Admin for ERMAX submission.',
        reject: 'Request rejected. The applicant has been notified.',
      }
      toast.success(msgs[action])
      navigate('/workflow/hod/queue')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Action failed.')
    } finally { setSubmitting(false) }
  }

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary-500 border-t-transparent" />
    </div>
  )
  if (!req) return null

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
            Submitted by <span className="font-semibold text-slate-600 dark:text-slate-300">{req.submitted_by?.full_name}</span> · {formatDate(req.created_at)}
          </p>
        </div>
        <StatusBadge status={req.status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-4">
          {/* Key Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Metric icon={MdCalendarToday} label="Expected Date" value={formatDate(req.expected_date)} />
            <Metric icon={MdMonetizationOn} label="Estimated Budget" value={formatCurrency(req.estimated_budget)} highlight />
            <Metric icon={MdPerson} label="Department" value={req.submitted_by?.department || '—'} />
          </div>

          <div className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 p-5 space-y-4 shadow-sm">
            <Section label="Description" text={req.description} />
            <Section label="Purpose" text={req.purpose} />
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
          </div>

          {/* Supporting Documents */}
          <RequestLetterSection request={req} />

          {/* Action Panel */}
          {canReview && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 p-5 space-y-4 shadow-sm"
            >
              <h2 className="font-semibold text-slate-800 dark:text-white">Take Action</h2>

              {/* Action buttons */}
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => setAction('approve')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all
                    ${action === 'approve'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400'
                      : 'border-slate-200 dark:border-dark-600 text-slate-600 dark:text-dark-300 hover:border-emerald-300'}`}
                >
                  <MdCheckCircle className="text-lg" /> Approve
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

              {action && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Comment {action === 'reject' && <span className="text-red-500">*</span>}
                      {action === 'approve' && <span className="text-slate-400 font-normal">(optional)</span>}
                    </label>
                    <textarea
                      rows={3}
                      value={comment}
                      onChange={e => setComment(e.target.value)}
                      placeholder={
                        action === 'approve' ? 'Add a comment (optional)…' :
                        'Provide the reason for rejection…'
                      }
                      className="input-field resize-none"
                    />
                  </div>

                  {action === 'approve' && (
                    <div className="bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-800/30 rounded-xl p-3 text-sm text-emerald-700 dark:text-emerald-400">
                      <strong>Note:</strong> Approving will return the request to Admin for ERMAX submission.
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-3">
                    <button onClick={() => { setAction(null); setComment('') }} className="btn-ghost text-sm">Cancel</button>
                    <button
                      onClick={handleSubmitAction}
                      disabled={submitting}
                      className={`btn-primary text-sm flex items-center gap-2 ${
                        action === 'reject' ? '!bg-red-600 hover:!bg-red-700' :
                        action === 'return' ? '!bg-amber-600 hover:!bg-amber-700' : ''
                      }`}
                    >
                      {submitting ? 'Processing…' : `Confirm ${action === 'approve' ? 'Approval' : 'Rejection'}`}
                    </button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}

          {!canReview && (
            <div className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between gap-3 flex-wrap border-b border-slate-100 dark:border-dark-700 pb-3">
                <h3 className="font-bold text-slate-800 dark:text-white text-sm uppercase tracking-wider">
                  HOD Review Summary (Read-Only)
                </h3>
                {req.status === 'rejected_by_hod' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border border-red-200 dark:border-red-800">
                    <MdCancel className="text-sm text-red-600" /> Rejected by HOD
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    <MdCheckCircle className="text-sm text-emerald-600" /> Approved by HOD
                  </span>
                )}
              </div>

              {req.hod_comment ? (
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Review Remarks / Comment</p>
                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed bg-slate-50 dark:bg-dark-750 p-3.5 rounded-xl border border-slate-200/60 dark:border-dark-600">
                    {req.hod_comment}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">No specific review comments recorded.</p>
              )}

              {req.hod_reviewed_by && (
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
                  <span>Reviewed by: <strong className="text-slate-700 dark:text-slate-200">{req.hod_reviewed_by.full_name}</strong></span>
                  <span>{req.hod_reviewed_at ? new Date(req.hod_reviewed_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—'}</span>
                </div>
              )}
            </div>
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

function Metric({ icon: Icon, label, value, highlight }) {
  return (
    <div className="bg-white dark:bg-dark-800 rounded-xl border border-slate-100 dark:border-dark-700 p-3 shadow-sm">
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className="text-slate-400 text-sm" />
        <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">{label}</p>
      </div>
      <p className={`text-sm font-bold ${highlight ? 'text-primary-600 dark:text-primary-400' : 'text-slate-800 dark:text-white'}`}>{value}</p>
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
