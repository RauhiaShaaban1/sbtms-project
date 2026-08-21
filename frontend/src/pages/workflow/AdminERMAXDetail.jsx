import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  MdArrowBack, MdCloudUpload, MdCheckCircle, MdCancel,
  MdAttachMoney, MdPerson,
} from 'react-icons/md'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { workflowService } from '../../services'
import StatusBadge from '../../components/common/StatusBadge'

const fmtCur  = (n) => n != null ? `TZS ${Number(n).toLocaleString()}` : '—'
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

export default function AdminERMAXDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [request, setRequest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [responseAction, setResponseAction] = useState(null)
  const { register, handleSubmit } = useForm()

  const load = () => workflowService.getRequest(id)
    .then(r => { setRequest(r.data); setLoading(false) })
    .catch(() => { toast.error('Failed to load.'); setLoading(false) })

  useEffect(() => { load() }, [id])

  const handleSubmitToERMAX = async (data) => {
    setSubmitting(true)
    try {
      await workflowService.submitToERMAX(id, data)
      toast.success('Request submitted to ERMAX!')
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit to ERMAX.')
    } finally { setSubmitting(false) }
  }

  const handleERMAXResponse = async (data) => {
    if (!responseAction) return
    setSubmitting(true)
    try {
      await workflowService.recordERMAXResponse(id, {
        ermax_status: responseAction,
        approved_amount: data.approved_amount,
        response_notes: data.response_notes,
      })
      toast.success('ERMAX response recorded!')
      navigate('/workflow/admin/ermax-queue')
    } catch (err) {
      const msg = err.response?.data
      toast.error(typeof msg === 'object' ? Object.values(msg).flat().join(' ') : 'Failed.')
    } finally { setSubmitting(false) }
  }

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent" /></div>
  if (!request) return <div className="text-center py-20 text-slate-400">Request not found.</div>

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/workflow/admin/ermax-queue" className="btn-ghost text-sm flex items-center gap-1">
          <MdArrowBack /> Back
        </Link>
        <h1 className="flex-1 text-xl font-bold text-slate-900 dark:text-white">
          ERMAX Management: #{request.id}
        </h1>
        <StatusBadge status={request.status} />
      </div>

      {/* Request Info */}
      <div className="card space-y-3">
        <h2 className="font-semibold text-slate-800 dark:text-white text-lg">{request.title}</h2>
        <div className="flex flex-wrap gap-4 text-sm text-slate-600">
          <span className="flex items-center gap-1"><MdPerson className="text-primary-500" /> {request.submitted_by?.full_name}</span>
          <span className="flex items-center gap-1"><MdAttachMoney className="text-primary-500" /> {fmtCur(request.estimated_budget)}</span>
        </div>
        {request.hod_comment && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl border border-emerald-200 dark:border-emerald-800">
            <p className="text-xs font-medium text-emerald-700 mb-1">HOD Comment</p>
            <p className="text-sm text-emerald-800 dark:text-emerald-200">{request.hod_comment}</p>
          </div>
        )}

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
      </div>

      {/* Submit to ERMAX */}
      {request.status === 'approved_by_hod' && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card">
          <h3 className="font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
            <MdCloudUpload className="text-primary-500" /> Submit to ERMAX
          </h3>
          <form onSubmit={handleSubmit(handleSubmitToERMAX)} className="space-y-3">
            <div>
              <label className="label">ERMAX Reference Number (optional)</label>
              <input {...register('ermax_reference')} className="input-field" placeholder="e.g., ERMAX-2024-001" />
            </div>
            <div>
              <label className="label">Notes</label>
              <textarea {...register('notes')} rows={2} className="input-field resize-none" placeholder="Any submission notes..." />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full flex items-center justify-center gap-2">
              <MdCloudUpload /> {submitting ? 'Submitting…' : 'Submit to ERMAX'}
            </button>
          </form>
        </motion.div>
      )}

      {/* Record ERMAX Response */}
      {['sent_to_ermax', 'ermax_processing'].includes(request.status) && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card">
          <h3 className="font-semibold text-slate-800 dark:text-white mb-4">Record ERMAX Response</h3>
          {request.ermax_reference && (
            <p className="text-sm text-slate-500 mb-3">ERMAX Ref: <span className="font-mono font-semibold">{request.ermax_reference}</span></p>
          )}
          <form onSubmit={handleSubmit(handleERMAXResponse)} className="space-y-3">
            <div>
              <label className="label">Approved Amount (if ERMAX approves)</label>
              <input {...register('approved_amount')} type="number" step="0.01" className="input-field" placeholder="e.g. 500000" />
            </div>
            <div>
              <label className="label">ERMAX Response Notes / Reason</label>
              <textarea {...register('response_notes')} rows={3} className="input-field resize-none" placeholder="Notes from ERMAX..." />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={submitting} onClick={() => setResponseAction('approved')}
                className="flex-1 btn-primary flex items-center justify-center gap-2">
                <MdCheckCircle /> {submitting && responseAction === 'approved' ? 'Saving…' : 'ERMAX Approved'}
              </button>
              <button type="submit" disabled={submitting} onClick={() => setResponseAction('rejected')}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-xl font-medium transition-colors flex items-center justify-center gap-2">
                <MdCancel /> {submitting && responseAction === 'rejected' ? 'Saving…' : 'ERMAX Rejected'}
              </button>
            </div>
          </form>
        </motion.div>
      )}
    </div>
  )
}
