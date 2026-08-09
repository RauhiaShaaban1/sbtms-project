import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  MdAdd, MdSearch, MdRefresh, MdEdit, MdSend, MdDelete,
  MdVisibility, MdTimeline, MdPictureAsPdf, MdPrint,
} from 'react-icons/md'
import toast from 'react-hot-toast'
import { workflowService } from '../../services'
import StatusBadge from '../../components/common/StatusBadge'

export default function MyRequests() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const navigate = useNavigate()

  const fetchRequests = async () => {
    setLoading(true)
    try {
      const params = {}
      if (statusFilter) params.status = statusFilter
      if (search) params.search = search
      const res = await workflowService.getRequests(params)
      setRequests(res.data.results || res.data)
    } catch {
      toast.error('Failed to load requests.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchRequests() }, [statusFilter, search])

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
  const formatCurrency = (n) => n != null ? `TZS ${Number(n).toLocaleString()}` : '—'

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Activity Requests</h1>
          <p className="text-slate-500 dark:text-dark-400 text-sm mt-0.5">Manage, track, and submit all your activity budget requests</p>
        </div>
        <Link to="/workflow/submit" className="btn-primary flex items-center gap-2 text-sm shadow-md">
          <MdAdd className="text-lg" /> New Request
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
          <input
            type="text"
            placeholder="Search requests by title, purpose..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field pl-10 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="input-field text-sm w-52"
        >
          <option value="">All Statuses</option>
          <option value="draft">Draft (Unsubmitted)</option>
          <option value="submitted">Submitted</option>
          <option value="under_admin_review">Under Admin Review</option>
          <option value="sent_to_hod">Under HOD Review</option>
          <option value="sent_to_ermax">ERMAX Processing</option>
          <option value="returned_from_ermax">Payment Request</option>
          <option value="completed">Completed</option>
          <option value="returned_for_correction">Returned for Correction</option>
        </select>
        <button onClick={fetchRequests} className="btn-ghost flex items-center gap-2 text-sm">
          <MdRefresh className="text-base" /> Refresh
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary-500 border-t-transparent" />
        </div>
      ) : requests.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 shadow-xs">
          <p className="text-slate-400 text-lg mb-3">No activity requests found</p>
          <Link to="/workflow/submit" className="btn-primary inline-flex items-center gap-2 text-sm">
            <MdAdd /> Create Your First Request
          </Link>
        </div>
      ) : (
        <div className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-dark-700 bg-slate-50/50 dark:bg-dark-750/50">
                  <th className="text-left px-4 py-3.5 text-slate-500 dark:text-dark-400 font-semibold text-xs uppercase tracking-wider">#</th>
                  <th className="text-left px-4 py-3.5 text-slate-500 dark:text-dark-400 font-semibold text-xs uppercase tracking-wider">Title</th>
                  <th className="text-left px-4 py-3.5 text-slate-500 dark:text-dark-400 font-semibold text-xs uppercase tracking-wider hidden sm:table-cell">Expected Date</th>
                  <th className="text-left px-4 py-3.5 text-slate-500 dark:text-dark-400 font-semibold text-xs uppercase tracking-wider hidden md:table-cell">Estimated Budget</th>
                  <th className="text-left px-4 py-3.5 text-slate-500 dark:text-dark-400 font-semibold text-xs uppercase tracking-wider">Status</th>
                  <th className="text-left px-4 py-3.5 text-slate-500 dark:text-dark-400 font-semibold text-xs uppercase tracking-wider hidden lg:table-cell">Created</th>
                  <th className="text-right px-4 py-3.5 text-slate-500 dark:text-dark-400 font-semibold text-xs uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-dark-700">
                {requests.map((r, i) => (
                  <motion.tr
                    key={r.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.02 }}
                    className="hover:bg-slate-50/80 dark:hover:bg-dark-750/60 transition-colors"
                  >
                    <td className="px-4 py-3.5 text-slate-400 font-mono text-xs">#{r.id}</td>
                    <td className="px-4 py-3.5 font-medium text-slate-800 dark:text-white max-w-xs truncate">
                      <Link to={`/workflow/requests/${r.id}`} className="hover:text-primary-600 transition-colors">
                        {r.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 hidden sm:table-cell text-xs">{formatDate(r.expected_date)}</td>
                    <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300 font-semibold hidden md:table-cell text-xs">{formatCurrency(r.estimated_budget)}</td>
                    <td className="px-4 py-3.5"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3.5 text-slate-400 text-xs hidden lg:table-cell">{formatDate(r.created_at)}</td>
                    <td className="px-4 py-3.5 text-right">
                      <RequestActions request={r} onRefresh={fetchRequests} navigate={navigate} />
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

function RequestActions({ request, onRefresh, navigate }) {
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const handleSubmit = async () => {
    if (!window.confirm(`Are you sure you want to submit request #${request.id} for review?`)) return
    setSubmitting(true)
    try {
      await workflowService.submitRequest(request.id)
      toast.success('Request submitted successfully!')
      onRefresh()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit request.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete draft request #${request.id}? This action cannot be undone.`)) return
    setDeleting(true)
    try {
      await workflowService.deleteRequest(request.id)
      toast.success('Draft request deleted.')
      onRefresh()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete request.')
    } finally {
      setDeleting(false)
    }
  }

  const handlePrint = () => {
    navigate(`/workflow/requests/${request.id}`)
    setTimeout(() => window.print(), 500)
  }

  const isDraft = request.status === 'draft'
  const isSubmitted = request.status === 'submitted'
  const isCompleted = request.status === 'completed'
  const hasPDF = Boolean(request.request_letter || request.attachment)

  return (
    <div className="flex items-center justify-end gap-1.5">
      {/* ✏️ 📤 🗑️ DRAFT STATUS ACTIONS */}
      {isDraft && (
        <>
          <Link
            to={`/workflow/requests/${request.id}/edit`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50 transition-colors"
            title="Edit / Continue Request"
          >
            <MdEdit className="text-sm" />
            <span>Edit</span>
          </Link>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-xs"
            title="Submit Request for Review"
          >
            <MdSend className="text-sm" />
            <span>{submitting ? '...' : 'Submit'}</span>
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
            title="Delete Draft"
          >
            <MdDelete className="text-base" />
          </button>
        </>
      )}

      {/* 👁️ 📊 SUBMITTED STATUS ACTIONS */}
      {isSubmitted && (
        <>
          <Link
            to={`/workflow/requests/${request.id}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-dark-700 dark:text-slate-300 transition-colors"
            title="View Request Details"
          >
            <MdVisibility className="text-sm" />
            <span>View</span>
          </Link>
          <Link
            to={`/workflow/requests/${request.id}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 transition-colors"
            title="Track Progress Timeline"
          >
            <MdTimeline className="text-sm" />
            <span className="hidden sm:inline">Track Progress</span>
          </Link>
        </>
      )}

      {/* 👁️ 📊 📄 UNDER REVIEW / HOD / ERMAX / PAYMENT ACTIONS */}
      {!isDraft && !isSubmitted && !isCompleted && (
        <>
          <Link
            to={`/workflow/requests/${request.id}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-dark-700 dark:text-slate-300 transition-colors"
            title="View Request Details"
          >
            <MdVisibility className="text-sm" />
            <span>View</span>
          </Link>
          <Link
            to={`/workflow/requests/${request.id}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 transition-colors"
            title="Track Progress Timeline"
          >
            <MdTimeline className="text-sm" />
            <span className="hidden sm:inline">Track Progress</span>
          </Link>
          {hasPDF && (
            <a
              href={request.request_letter || request.attachment}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-purple-50 text-purple-700 hover:bg-purple-100 dark:bg-purple-900/30 dark:text-purple-300 transition-colors"
              title="Download Request Letter PDF"
            >
              <MdPictureAsPdf className="text-sm" />
              <span className="hidden md:inline">PDF</span>
            </a>
          )}
        </>
      )}

      {/* 👁️ 📄 🖨️ APPROVED / COMPLETED ACTIONS */}
      {isCompleted && (
        <>
          <Link
            to={`/workflow/requests/${request.id}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-dark-700 dark:text-slate-300 transition-colors"
            title="View Details"
          >
            <MdVisibility className="text-sm" />
            <span>View</span>
          </Link>
          {hasPDF && (
            <a
              href={request.request_letter || request.attachment}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-300 transition-colors"
              title="Download Approved Document"
            >
              <MdPictureAsPdf className="text-sm" />
              <span className="hidden sm:inline">PDF</span>
            </a>
          )}
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:hover:bg-dark-700 transition-colors"
            title="Print Request Details"
          >
            <MdPrint className="text-sm" />
          </button>
        </>
      )}
    </div>
  )
}
