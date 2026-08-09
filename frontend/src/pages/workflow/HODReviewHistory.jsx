import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  MdHistory, MdCheckCircle, MdCancel, MdSearch, MdRefresh,
  MdVisibility, MdCalendarToday, MdFilterList,
} from 'react-icons/md'
import toast from 'react-hot-toast'
import { workflowService } from '../../services'

const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
const formatDT   = (d) => d ? new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—'
const formatCurrency = (n) => n != null ? `TZS ${Number(n).toLocaleString()}` : '—'

export default function HODReviewHistory() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [decisionFilter, setDecisionFilter] = useState('all') // 'all' | 'approved' | 'rejected'
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const fetchHistory = async () => {
    setLoading(true)
    try {
      // Fetch requests accessible to HOD
      const res = await workflowService.getRequests()
      const allReqs = res.data.results || res.data

      // Filter to only requests reviewed by HOD (status is NOT 'sent_to_hod' and NOT 'draft' / 'submitted')
      const reviewed = allReqs.filter(r =>
        ['approved_by_hod', 'rejected_by_hod', 'sent_to_ermax', 'ermax_processing',
         'returned_from_ermax', 'payment_request_generated', 'ready_for_payment', 'completed'].includes(r.status) ||
        Boolean(r.hod_reviewed_at || r.hod_comment)
      )
      setRequests(reviewed)
    } catch {
      toast.error('Failed to load review history.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchHistory() }, [])

  // Helper to determine if HOD approved or rejected
  const isApproved = (r) => r.status !== 'rejected_by_hod'
  const isRejected = (r) => r.status === 'rejected_by_hod'

  // Summary Metrics
  const totalReviewed = requests.length
  const totalApproved = requests.filter(isApproved).length
  const totalRejected = requests.filter(isRejected).length

  // Filtered dataset
  const filteredRequests = useMemo(() => {
    return requests.filter(r => {
      // Decision filter
      if (decisionFilter === 'approved' && !isApproved(r)) return false
      if (decisionFilter === 'rejected' && !isRejected(r)) return false

      // Search filter (Title, Applicant name, Department)
      if (search.trim()) {
        const q = search.toLowerCase()
        const titleMatch = r.title?.toLowerCase().includes(q)
        const nameMatch  = r.submitted_by?.full_name?.toLowerCase().includes(q)
        const deptMatch  = r.submitted_by?.department?.toLowerCase().includes(q)
        const remarkMatch = r.hod_comment?.toLowerCase().includes(q)
        if (!titleMatch && !nameMatch && !deptMatch && !remarkMatch) return false
      }

      // Date range filter
      if (startDate) {
        const reqDate = new Date(r.hod_reviewed_at || r.updated_at || r.created_at)
        if (reqDate < new Date(startDate)) return false
      }
      if (endDate) {
        const reqDate = new Date(r.hod_reviewed_at || r.updated_at || r.created_at)
        const endFilter = new Date(endDate)
        endFilter.setHours(23, 59, 59, 999)
        if (reqDate > endFilter) return false
      }

      return true
    })
  }, [requests, decisionFilter, search, startDate, endDate])

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Review History — HOD</h1>
          <p className="text-slate-500 dark:text-dark-400 text-sm mt-0.5">Audit log of all activity requests reviewed and decided by Head of Department</p>
        </div>
        <button onClick={fetchHistory} className="btn-ghost flex items-center gap-2 text-sm">
          <MdRefresh className="text-base" /> Refresh History
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 p-5 shadow-xs flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center text-2xl flex-shrink-0">
            <MdHistory />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Total Reviewed</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">{totalReviewed}</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 p-5 shadow-xs flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-2xl flex-shrink-0">
            <MdCheckCircle />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Approved Requests</p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{totalApproved}</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 p-5 shadow-xs flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 flex items-center justify-center text-2xl flex-shrink-0">
            <MdCancel />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Rejected Requests</p>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-0.5">{totalRejected}</p>
          </div>
        </motion.div>
      </div>

      {/* Control Bar: Filters & Search */}
      <div className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Decision Tabs */}
          <div className="flex items-center bg-slate-100 dark:bg-dark-750 p-1 rounded-xl">
            <button
              onClick={() => setDecisionFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                decisionFilter === 'all'
                  ? 'bg-white dark:bg-dark-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              All ({totalReviewed})
            </button>
            <button
              onClick={() => setDecisionFilter('approved')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                decisionFilter === 'approved'
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400'
              }`}
            >
              Approved ({totalApproved})
            </button>
            <button
              onClick={() => setDecisionFilter('rejected')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                decisionFilter === 'rejected'
                  ? 'bg-red-500 text-white shadow-xs'
                  : 'text-slate-500 hover:text-red-600 dark:hover:text-red-400'
              }`}
            >
              Rejected ({totalRejected})
            </button>
          </div>

          {/* Search Box */}
          <div className="relative flex-1 min-w-[220px]">
            <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
            <input
              type="text"
              placeholder="Search by Title, Applicant, Department, or Remarks..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-field pl-10 text-xs py-2"
            />
          </div>
        </div>

        {/* Date Filter Bar */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-dark-700/60 text-xs">
          <span className="flex items-center gap-1 font-medium text-slate-400">
            <MdFilterList /> Filter by Date Range:
          </span>
          <div className="flex items-center gap-1.5">
            <label className="text-slate-500">From:</label>
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              className="input-field text-xs py-1 px-2 w-auto"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <label className="text-slate-500">To:</label>
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              className="input-field text-xs py-1 px-2 w-auto"
            />
          </div>
          {(startDate || endDate || search || decisionFilter !== 'all') && (
            <button
              onClick={() => { setStartDate(''); setEndDate(''); setSearch(''); setDecisionFilter('all') }}
              className="text-xs text-primary-600 hover:text-primary-700 underline font-medium ml-auto"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* History Table */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary-500 border-t-transparent" />
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 shadow-xs">
          <MdHistory className="text-5xl text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 dark:text-dark-300 font-semibold">No reviewed requests found</p>
          <p className="text-xs text-slate-400 mt-1">Adjust filters or search parameters to find records</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-dark-700 bg-slate-50/50 dark:bg-dark-750/50">
                  <th className="text-left px-4 py-3.5 text-slate-500 dark:text-dark-400 font-semibold text-xs uppercase tracking-wider">#</th>
                  <th className="text-left px-4 py-3.5 text-slate-500 dark:text-dark-400 font-semibold text-xs uppercase tracking-wider">Activity Title</th>
                  <th className="text-left px-4 py-3.5 text-slate-500 dark:text-dark-400 font-semibold text-xs uppercase tracking-wider">Applicant Name</th>
                  <th className="text-left px-4 py-3.5 text-slate-500 dark:text-dark-400 font-semibold text-xs uppercase tracking-wider hidden md:table-cell">Department</th>
                  <th className="text-left px-4 py-3.5 text-slate-500 dark:text-dark-400 font-semibold text-xs uppercase tracking-wider hidden lg:table-cell">Estimated Budget</th>
                  <th className="text-left px-4 py-3.5 text-slate-500 dark:text-dark-400 font-semibold text-xs uppercase tracking-wider">Decision</th>
                  <th className="text-left px-4 py-3.5 text-slate-500 dark:text-dark-400 font-semibold text-xs uppercase tracking-wider hidden sm:table-cell">Review Date</th>
                  <th className="text-left px-4 py-3.5 text-slate-500 dark:text-dark-400 font-semibold text-xs uppercase tracking-wider hidden xl:table-cell">Remarks</th>
                  <th className="text-right px-4 py-3.5 text-slate-500 dark:text-dark-400 font-semibold text-xs uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-dark-700">
                {filteredRequests.map((r, i) => {
                  const approved = isApproved(r)
                  const reviewDate = r.hod_reviewed_at || r.updated_at

                  return (
                    <motion.tr
                      key={r.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.02 }}
                      className="hover:bg-slate-50/80 dark:hover:bg-dark-750/60 transition-colors"
                    >
                      <td className="px-4 py-3.5 text-slate-400 font-mono text-xs">#{r.id}</td>
                      <td className="px-4 py-3.5 font-medium text-slate-800 dark:text-white max-w-xs truncate">
                        {r.title}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300 font-medium text-xs">
                        {r.submitted_by?.full_name || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 text-xs hidden md:table-cell">
                        {r.submitted_by?.department || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300 font-semibold text-xs hidden lg:table-cell">
                        {formatCurrency(r.estimated_budget)}
                      </td>
                      <td className="px-4 py-3.5">
                        {approved ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            <MdCheckCircle className="text-sm text-emerald-600 dark:text-emerald-400" />
                            Approved
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border border-red-200 dark:border-red-800">
                            <MdCancel className="text-sm text-red-600 dark:text-red-400" />
                            Rejected
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-400 text-xs hidden sm:table-cell">
                        {formatDate(reviewDate)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 text-xs hidden xl:table-cell max-w-xs truncate">
                        {r.hod_comment || r.rejection_reason || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          to={`/workflow/hod/review/${r.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-dark-700 dark:text-slate-300 transition-colors"
                          title="View Read-Only Details"
                        >
                          <MdVisibility className="text-sm" />
                          <span>View Details</span>
                        </Link>
                      </td>
                    </motion.tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
