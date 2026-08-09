import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MdChevronRight, MdSearch, MdRefresh, MdInbox } from 'react-icons/md'
import toast from 'react-hot-toast'
import { workflowService } from '../../services'
import StatusBadge from '../../components/common/StatusBadge'

const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
const fmtCur  = (n) => n != null ? `TZS ${Number(n).toLocaleString()}` : '—'

export default function AdminReviewQueue() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const params = { status: 'submitted' }
      if (search) params.search = search
      const res = await workflowService.getRequests(params)
      setRequests(res.data.results || res.data)
    } catch { toast.error('Failed to load requests.') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [search])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Admin Review Queue</h1>
          <p className="text-slate-500 text-sm mt-0.5">Review submitted budget requests and forward to HOD or reject</p>
        </div>
        <button onClick={load} className="btn-ghost flex items-center gap-2 text-sm">
          <MdRefresh /> Refresh
        </button>
      </div>

      <div className="relative">
        <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input type="text" placeholder="Search requests…" value={search}
          onChange={e => setSearch(e.target.value)} className="input-field pl-9 text-sm max-w-sm" />
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary-500 border-t-transparent" />
        </div>
      ) : requests.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700">
          <MdInbox className="text-5xl text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400 text-lg">No submitted requests awaiting review</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-dark-700 bg-slate-50 dark:bg-dark-700">
                <th className="text-left px-4 py-3 text-slate-500 font-medium">#</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium">Title</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium hidden sm:table-cell">Submitted By</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium hidden md:table-cell">Role</th>
                <th className="text-right px-4 py-3 text-slate-500 font-medium hidden md:table-cell">Budget</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium hidden sm:table-cell">Date</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-dark-700">
              {requests.map((r, i) => (
                <motion.tr key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                  className="hover:bg-slate-50 dark:hover:bg-dark-750 transition-colors">
                  <td className="px-4 py-3 text-slate-400 font-mono">#{r.id}</td>
                  <td className="px-4 py-3 font-medium text-slate-800 dark:text-white max-w-[180px] truncate">{r.title}</td>
                  <td className="px-4 py-3 text-slate-500 hidden sm:table-cell">{r.submitted_by?.full_name}</td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-100 text-emerald-700 font-medium capitalize">
                      {r.submitted_by?.role?.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold hidden md:table-cell">{fmtCur(r.estimated_budget)}</td>
                  <td className="px-4 py-3 text-slate-400 text-xs hidden sm:table-cell">{fmtDate(r.created_at)}</td>
                  <td className="px-4 py-3">
                    <Link to={`/workflow/admin/review/${r.id}`}
                      className="text-primary-600 hover:text-primary-700 flex items-center gap-1 text-xs font-medium">
                      Review <MdChevronRight />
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
