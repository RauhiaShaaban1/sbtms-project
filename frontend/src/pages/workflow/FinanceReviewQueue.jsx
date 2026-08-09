import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MdChevronRight, MdSearch, MdRefresh, MdAccountBalance } from 'react-icons/md'
import toast from 'react-hot-toast'
import { workflowService } from '../../services'
import StatusBadge from '../../components/common/StatusBadge'

const formatDate     = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
const formatCurrency = (n) => n != null ? `TZS ${Number(n).toLocaleString()}` : '—'

export default function FinanceReviewQueue() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('pending_budget')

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
    } finally { setLoading(false) }
  }

  useEffect(() => { fetchRequests() }, [statusFilter, search])

  const pendingCount = requests.filter(r => r.status === 'pending_budget').length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Fund Requests — Budget Allocation</h1>
          <p className="text-slate-500 dark:text-dark-400 text-sm mt-0.5">Review and allocate budgets for approved activity requests</p>
        </div>
        {pendingCount > 0 && (
          <div className="flex items-center gap-2 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 px-3 py-2 rounded-xl text-sm font-medium">
            <MdAccountBalance />
            {pendingCount} awaiting allocation
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search requests…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field pl-9 text-sm"
          />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="input-field text-sm w-52">
          <option value="pending_budget">Pending Budget Allocation</option>
          <option value="budget_allocated">Budget Allocated</option>
          <option value="partially_funded">Partially Funded</option>
          <option value="budget_rejected">Budget Rejected</option>
          <option value="">All</option>
        </select>
        <button onClick={fetchRequests} className="btn-ghost flex items-center gap-2 text-sm">
          <MdRefresh /> Refresh
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary-500 border-t-transparent" />
        </div>
      ) : requests.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700">
          <MdAccountBalance className="text-5xl text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400 text-lg">No fund requests in this category</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-dark-700">
                <th className="text-left px-4 py-3 text-slate-500 dark:text-dark-400 font-medium">#</th>
                <th className="text-left px-4 py-3 text-slate-500 dark:text-dark-400 font-medium">Activity Title</th>
                <th className="text-left px-4 py-3 text-slate-500 dark:text-dark-400 font-medium hidden sm:table-cell">Submitted By</th>
                <th className="text-left px-4 py-3 text-slate-500 dark:text-dark-400 font-medium hidden md:table-cell">Requested Amount</th>
                <th className="text-left px-4 py-3 text-slate-500 dark:text-dark-400 font-medium hidden md:table-cell">Approved Amount</th>
                <th className="text-left px-4 py-3 text-slate-500 dark:text-dark-400 font-medium">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-dark-700">
              {requests.map((r, i) => (
                <motion.tr
                  key={r.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className="hover:bg-slate-50 dark:hover:bg-dark-750 transition-colors"
                >
                  <td className="px-4 py-3 text-slate-400 font-mono">#{r.id}</td>
                  <td className="px-4 py-3 font-medium text-slate-800 dark:text-white max-w-[180px] truncate">{r.title}</td>
                  <td className="px-4 py-3 text-slate-500 hidden sm:table-cell">{r.submitted_by?.full_name}</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300 font-semibold hidden md:table-cell">{formatCurrency(r.estimated_budget)}</td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    {r.approved_amount
                      ? <span className="text-emerald-600 font-semibold">{formatCurrency(r.approved_amount)}</span>
                      : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-3">
                    <Link to={`/workflow/finance/review/${r.id}`} className="text-primary-600 hover:text-primary-700 flex items-center gap-1 text-xs font-medium">
                      {r.status === 'pending_budget' ? 'Allocate' : 'View'} <MdChevronRight />
                    </Link>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
