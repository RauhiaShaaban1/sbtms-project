import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MdChevronRight, MdRefresh, MdPayment, MdCheckCircle } from 'react-icons/md'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { workflowService } from '../../services'
import StatusBadge from '../../components/common/StatusBadge'
import Modal from '../../components/common/Modal'

const fmtCur = (n) => n != null ? `TZS ${Number(n).toLocaleString()}` : '—'

export default function AdminPaymentQueue() {
  const navigate = useNavigate()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [generating, setGenerating] = useState(false)
  const { register, handleSubmit, reset } = useForm()

  const load = async () => {
    setLoading(true)
    try {
      const res = await workflowService.getRequests({ status: 'returned_from_ermax' })
      setRequests(res.data.results || res.data)
    } catch { toast.error('Failed to load.') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const openGenerate = (r) => { setSelectedRequest(r); reset(); setShowModal(true) }

  const onGenerate = async (data) => {
    if (!selectedRequest) return
    setGenerating(true)
    try {
      await workflowService.generatePayment(selectedRequest.id, { notes: data.notes || '' })
      toast.success('Payment Request generated and released to applicant!')
      setShowModal(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to generate payment request.')
    } finally { setGenerating(false) }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MdPayment className="text-primary-500" /> Payment Requests
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">Generate payment requests for ERMAX-approved budgets</p>
        </div>
        <button onClick={load} className="btn-ghost flex items-center gap-2 text-sm">
          <MdRefresh /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary-500 border-t-transparent" />
        </div>
      ) : requests.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700">
          <MdCheckCircle className="text-5xl text-emerald-300 mx-auto mb-3" />
          <p className="text-slate-400 text-lg">No requests awaiting payment generation</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-dark-700 bg-slate-50 dark:bg-dark-700">
                <th className="text-left px-4 py-3 text-slate-500 font-medium">#</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium">Title</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium hidden sm:table-cell">Applicant</th>
                <th className="text-right px-4 py-3 text-slate-500 font-medium">Approved Amount</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-dark-700">
              {requests.map((r, i) => (
                <motion.tr key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                  className="hover:bg-slate-50 dark:hover:bg-dark-750 transition-colors">
                  <td className="px-4 py-3 text-slate-400 font-mono">#{r.id}</td>
                  <td className="px-4 py-3 font-medium text-slate-800 dark:text-white max-w-[200px] truncate">{r.title}</td>
                  <td className="px-4 py-3 text-slate-500 hidden sm:table-cell">{r.submitted_by?.full_name}</td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-600">{fmtCur(r.approved_amount)}</td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-3">
                    <button onClick={() => openGenerate(r)}
                      className="flex items-center gap-1 text-xs font-medium text-emerald-600 hover:text-emerald-700">
                      Generate <MdChevronRight />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Generate Payment Request">
        {selectedRequest && (
          <form onSubmit={handleSubmit(onGenerate)} className="space-y-4">
            <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl border border-emerald-200">
              <p className="text-sm font-semibold text-slate-700 dark:text-white">{selectedRequest.title}</p>
              <p className="text-emerald-700 font-bold text-lg mt-1">{fmtCur(selectedRequest.approved_amount)}</p>
              <p className="text-xs text-slate-500 mt-1">Applicant: {selectedRequest.submitted_by?.full_name}</p>
            </div>
            <div>
              <label className="label">Additional Notes (optional)</label>
              <textarea {...register('notes')} rows={2} className="input-field resize-none" placeholder="Any payment notes..." />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={generating} className="flex-1 btn-primary flex items-center justify-center gap-2">
                <MdPayment /> {generating ? 'Generating…' : 'Generate & Release Payment Request'}
              </button>
              <button type="button" onClick={() => setShowModal(false)} className="flex-1 btn-secondary">Cancel</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
