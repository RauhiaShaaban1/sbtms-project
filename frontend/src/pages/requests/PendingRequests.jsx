import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MdPendingActions, MdCheck, MdClose, MdRefresh, MdAttachFile } from 'react-icons/md'
import { requestService } from '../../services'
import Badge from '../../components/common/Badge'
import Modal from '../../components/common/Modal'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import toast from 'react-hot-toast'

const fmt = (n) => `TZS ${Number(n || 0).toLocaleString()}`

export default function PendingRequests() {
  const [requests, setRequests]     = useState([])
  const [loading, setLoading]       = useState(true)
  const [selected, setSelected]     = useState(null)
  const [action, setAction]         = useState(null)
  const [comment, setComment]       = useState('')
  const [submitting, setSubmitting] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const r = await requestService.pending()
      setRequests(r.data.results || r.data)
    } catch {}
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const openModal  = (req, act) => { setSelected(req); setAction(act); setComment('') }
  const closeModal = () => { setSelected(null); setAction(null); setComment('') }

  const handleReview = async () => {
    setSubmitting(true)
    try {
      await requestService.review(selected.id, { action, comment })
      toast.success(`Request ${action === 'approve' ? 'approved' : 'rejected'}!`)
      closeModal(); load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Action failed.')
    } finally { setSubmitting(false) }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Pending Requests</h1>
          <p className="text-sm text-slate-500 mt-0.5">{requests.length} requests awaiting review</p>
        </div>
        <button onClick={load} className="btn-secondary text-sm"><MdRefresh /> Refresh</button>
      </div>

      {loading ? <LoadingSpinner text="Loading pending requests..." /> : requests.length === 0 ? (
        <div className="card text-center py-16">
          <MdPendingActions className="text-5xl text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">No pending requests</p>
          <p className="text-slate-400 text-sm mt-1">All requests have been reviewed.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((r, i) => (
            <motion.div key={r.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="card border border-amber-100 dark:border-amber-900/20 hover:shadow-md transition-all">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex-1 space-y-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-slate-400">REQ #{r.id}</span>
                    <Badge status={r.status} />
                    <span className="text-xs text-slate-400">{new Date(r.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-slate-400 mb-0.5">Requester</p>
                      <p className="font-semibold text-slate-800 dark:text-white">{r.requester?.first_name} {r.requester?.last_name}</p>
                      <p className="text-xs text-slate-400">{r.requester?.department || r.requester?.email}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 mb-0.5">Activity</p>
                      <p className="font-medium text-slate-700 dark:text-slate-300">{r.activity?.name}</p>
                      <p className="text-xs text-emerald-600">Balance: {fmt(r.activity?.remaining_balance)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 mb-0.5">Amount</p>
                      <p className="font-bold text-lg text-primary-700 dark:text-primary-400">{fmt(r.amount)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 mb-0.5">Purpose</p>
                      <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed line-clamp-3">{r.purpose}</p>
                    </div>
                  </div>
                  {r.attachment && (
                    <a href={r.attachment} target="_blank" rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-primary-600 hover:text-primary-700">
                      <MdAttachFile className="text-sm" /> View Attachment
                    </a>
                  )}
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button onClick={() => openModal(r, 'approve')} className="btn-success text-sm px-3">
                    <MdCheck /> Approve
                  </button>
                  <button onClick={() => openModal(r, 'reject')} className="btn-danger text-sm px-3">
                    <MdClose /> Reject
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <Modal open={Boolean(selected && action)} onClose={closeModal}
        title={action === 'approve' ? '✅ Approve Fund Request' : '❌ Reject Fund Request'}>
        {selected && (
          <div className="space-y-4">
            <div className={`p-4 rounded-xl text-sm ${action === 'approve' ? 'bg-emerald-50 border border-emerald-200' : 'bg-red-50 border border-red-200'}`}>
              <p className="font-medium text-slate-700 mb-2">
                {action === 'approve'
                  ? `Approve ${fmt(selected.amount)} for ${selected.requester?.first_name}?`
                  : `Reject this request from ${selected.requester?.first_name}?`}
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <span className="text-slate-500">Activity: <strong>{selected.activity?.name}</strong></span>
                <span className="text-slate-500">Available: <strong className="text-emerald-600">{fmt(selected.activity?.remaining_balance)}</strong></span>
              </div>
            </div>
            <div>
              <label className="label">{action === 'approve' ? 'Comment (optional)' : 'Rejection Reason *'}</label>
              <textarea value={comment} onChange={e => setComment(e.target.value)} rows={3}
                placeholder={action === 'approve' ? 'Add optional comment...' : 'Explain the rejection reason...'}
                className="input-field resize-none" />
            </div>
            <div className="flex gap-3">
              <button onClick={closeModal} className="btn-secondary flex-1 justify-center">Cancel</button>
              <button onClick={handleReview}
                disabled={submitting || (action === 'reject' && !comment.trim())}
                className={`flex-1 justify-center ${action === 'approve' ? 'btn-success' : 'btn-danger'}`}>
                {submitting ? 'Processing...' : action === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
