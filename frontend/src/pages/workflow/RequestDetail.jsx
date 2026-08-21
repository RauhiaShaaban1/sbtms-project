import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  MdArrowBack, MdEdit, MdSend, MdAttachFile, MdHistory,
  MdPerson, MdCalendarToday, MdMonetizationOn, MdDescription,
} from 'react-icons/md'
import toast from 'react-hot-toast'
import { workflowService } from '../../services'
import { useAuth } from '../../context/AuthContext'
import StatusBadge from '../../components/common/StatusBadge'
import StatusTimeline from '../../components/common/StatusTimeline'
import RequestLetterSection from '../../components/common/RequestLetterSection'

const formatDate   = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
const formatDT     = (d) => d ? new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—'
const formatCurrency = (n) => n != null ? `TZS ${Number(n).toLocaleString()}` : '—'

export default function RequestDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [req, setReq] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    try {
      const [rRes, hRes] = await Promise.all([
        workflowService.getRequest(id),
        workflowService.hodHistory(id),
      ])
      setReq(rRes.data)
      setHistory(hRes.data.results || hRes.data)
    } catch {
      toast.error('Failed to load request details.')
      navigate(-1)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [id])

  const canEdit = req && user?.role === 'user' && ['draft', 'returned_for_correction'].includes(req.status)
  const canResubmit = req && user?.role === 'user' && req.status === 'returned_for_correction'

  const handleResubmit = async () => {
    try {
      await workflowService.submitRequest(id)
      toast.success('Request resubmitted successfully!')
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to resubmit.')
    }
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
            <MdArrowBack /> Back
          </button>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{req.title}</h1>
          <p className="text-slate-400 text-sm mt-0.5">Request #{req.id} · Submitted {formatDate(req.created_at)}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <StatusBadge status={req.status} />
          {canEdit && (
            <Link to={`/workflow/requests/${id}/edit`} className="btn-ghost flex items-center gap-1 text-sm">
              <MdEdit /> Edit
            </Link>
          )}
          {canResubmit && (
            <button onClick={handleResubmit} className="btn-primary flex items-center gap-1 text-sm">
              <MdSend /> Resubmit
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Details */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 p-5 space-y-4 shadow-sm">
            <h2 className="font-semibold text-slate-800 dark:text-white text-sm uppercase tracking-wider">Request Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Detail icon={MdCalendarToday} label="Expected Date" value={formatDate(req.expected_date)} />
              <Detail icon={MdMonetizationOn} label="Estimated Budget" value={formatCurrency(req.estimated_budget)} />
              {req.approved_amount && (
                <Detail icon={MdMonetizationOn} label="Approved Amount" value={formatCurrency(req.approved_amount)} highlight />
              )}
              <Detail icon={MdPerson} label="Submitted By" value={req.submitted_by?.full_name} />
            </div>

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

            {req.attachment && !req.request_letter && (
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Attachment</p>
                <a href={req.attachment} target="_blank" rel="noreferrer"
                  className="flex items-center gap-2 text-primary-600 hover:text-primary-700 text-sm">
                  <MdAttachFile /> View Attachment
                </a>
              </div>
            )}
          </div>

          {/* Supporting Documents */}
          <RequestLetterSection request={req} />

          {/* HOD Comments */}
          {req.hod_comment && (
            <div className="bg-amber-50 dark:bg-amber-900/10 rounded-2xl border border-amber-200 dark:border-amber-800/30 p-5 space-y-2">
              <div className="flex items-center gap-2">
                <MdDescription className="text-amber-600" />
                <h3 className="font-semibold text-amber-800 dark:text-amber-400 text-sm">HOD Comment</h3>
              </div>
              <p className="text-sm text-amber-900 dark:text-amber-300">{req.hod_comment}</p>
              {req.hod_reviewed_by && (
                <p className="text-xs text-amber-500">By {req.hod_reviewed_by.full_name} · {formatDT(req.hod_reviewed_at)}</p>
              )}
            </div>
          )}

          {/* Finance Comments */}
          {req.finance_comment && (
            <div className="bg-purple-50 dark:bg-purple-900/10 rounded-2xl border border-purple-200 dark:border-purple-800/30 p-5 space-y-2">
              <div className="flex items-center gap-2">
                <MdMonetizationOn className="text-purple-600" />
                <h3 className="font-semibold text-purple-800 dark:text-purple-400 text-sm">Finance Officer Comment</h3>
              </div>
              <p className="text-sm text-purple-900 dark:text-purple-300">{req.finance_comment}</p>
              {req.finance_reviewed_by && (
                <p className="text-xs text-purple-500">By {req.finance_reviewed_by.full_name} · {formatDT(req.finance_reviewed_at)}</p>
              )}
            </div>
          )}
        </div>

        {/* Sidebar: Timeline + History */}
        <div className="space-y-4">
          <div className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 p-5 shadow-sm">
            <h2 className="font-semibold text-slate-800 dark:text-white text-sm uppercase tracking-wider mb-3">Progress</h2>
            <StatusTimeline status={req.status} />
          </div>

          {history.length > 0 && (
            <div className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <MdHistory className="text-slate-400" />
                <h2 className="font-semibold text-slate-800 dark:text-white text-sm uppercase tracking-wider">Approval History</h2>
              </div>
              <div className="space-y-3">
                {history.map(h => (
                  <div key={h.id} className="text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-700 dark:text-slate-300">{h.reviewer?.full_name}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                        h.action === 'approve' ? 'bg-green-100 text-green-700' :
                        h.action === 'reject'  ? 'bg-red-100 text-red-700' :
                        'bg-amber-100 text-amber-700'
                      }`}>{h.action_display}</span>
                    </div>
                    {h.comment && <p className="text-slate-500 dark:text-dark-400 mt-0.5 text-xs">{h.comment}</p>}
                    <p className="text-xs text-slate-400 mt-0.5">{formatDT(h.timestamp)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Detail({ icon: Icon, label, value, highlight }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-0.5">
        <Icon className="text-slate-400 text-sm" />
        <p className="text-xs text-slate-500 dark:text-dark-400 font-medium uppercase tracking-wider">{label}</p>
      </div>
      <p className={`text-sm font-semibold ${highlight ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-800 dark:text-white'}`}>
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
