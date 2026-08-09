import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  MdPendingActions, MdCheckCircle, MdReplay, MdCancel,
  MdChevronRight, MdRefresh,
} from 'react-icons/md'
import toast from 'react-hot-toast'
import { workflowService } from '../../services'
import { useAuth } from '../../context/AuthContext'
import StatusBadge from '../../components/common/StatusBadge'

const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
const formatCurrency = (n) => n != null ? `TZS ${Number(n).toLocaleString()}` : '—'

export default function HODDashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [recentRequests, setRecentRequests] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    try {
      const [statsRes, reqRes] = await Promise.all([
        workflowService.hodDash(),
        workflowService.getRequests({ status: 'sent_to_hod' }),
      ])
      setStats(statsRes.data)
      setRecentRequests((reqRes.data.results || reqRes.data).slice(0, 5))
    } catch {
      toast.error('Failed to load dashboard data.')
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const statCards = stats ? [
    {
      label: 'Pending Reviews',
      value: stats.pending_reviews,
      icon: MdPendingActions,
      color: 'bg-blue-500',
      bg: 'bg-blue-50 dark:bg-blue-900/20',
      text: 'text-blue-700 dark:text-blue-400',
      link: '/workflow/hod/queue',
    },
    {
      label: 'Approved',
      value: stats.approved_requests,
      icon: MdCheckCircle,
      color: 'bg-emerald-500',
      bg: 'bg-emerald-50 dark:bg-emerald-900/20',
      text: 'text-emerald-700 dark:text-emerald-400',
      link: '/workflow/hod/history',
    },
    {
      label: 'Total Reviewed',
      value: stats.total_reviewed,
      icon: MdReplay,
      color: 'bg-amber-500',
      bg: 'bg-amber-50 dark:bg-amber-900/20',
      text: 'text-amber-700 dark:text-amber-400',
      link: '/workflow/hod/history',
    },
    {
      label: 'Rejected',
      value: stats.rejected_requests,
      icon: MdCancel,
      color: 'bg-red-500',
      bg: 'bg-red-50 dark:bg-red-900/20',
      text: 'text-red-700 dark:text-red-400',
      link: '/workflow/hod/history',
    },
  ] : []

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Welcome, {user?.first_name} 👋
          </h1>
          <p className="text-slate-500 dark:text-dark-400 text-sm mt-0.5">Head of Department — Review Queue</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} className="btn-ghost flex items-center gap-2 text-sm">
            <MdRefresh /> Refresh
          </button>
          <Link to="/workflow/hod/queue" className="btn-primary text-sm">
            Open Review Queue
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-slate-100 dark:bg-dark-700 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((c, i) => (
            <Link key={c.label} to={c.link}>
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                className={`${c.bg} rounded-2xl p-5 border border-white/50 dark:border-dark-700/50 hover:scale-[1.02] transition-transform shadow-xs cursor-pointer`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-10 h-10 rounded-xl ${c.color} flex items-center justify-center`}>
                    <c.icon className="text-white text-xl" />
                  </div>
                </div>
                <p className={`text-3xl font-bold ${c.text}`}>{c.value}</p>
                <p className="text-sm text-slate-500 dark:text-dark-400 mt-1">{c.label}</p>
              </motion.div>
            </Link>
          ))}
        </div>
      )}

      {/* Pending Reviews Table */}
      <div className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-dark-700">
          <h2 className="font-semibold text-slate-800 dark:text-white">Pending Reviews</h2>
          <Link to="/workflow/hod/queue" className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1">
            View All <MdChevronRight />
          </Link>
        </div>

        {recentRequests.length === 0 ? (
          <div className="text-center py-10 text-slate-400">
            <MdCheckCircle className="text-4xl mx-auto mb-2 text-emerald-400" />
            <p>All caught up! No pending reviews.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-50 dark:border-dark-700">
                <th className="text-left px-5 py-3 text-slate-500 font-medium">Title</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium hidden sm:table-cell">Submitted By</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium hidden md:table-cell">Budget</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-dark-700">
              {recentRequests.map((r, i) => (
                <motion.tr
                  key={r.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.05 }}
                  className="hover:bg-slate-50 dark:hover:bg-dark-750 transition-colors"
                >
                  <td className="px-5 py-3 font-medium text-slate-800 dark:text-white max-w-[200px] truncate">{r.title}</td>
                  <td className="px-5 py-3 text-slate-500 hidden sm:table-cell">{r.submitted_by?.full_name}</td>
                  <td className="px-5 py-3 text-slate-700 dark:text-slate-300 font-semibold hidden md:table-cell">{formatCurrency(r.estimated_budget)}</td>
                  <td className="px-5 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-5 py-3">
                    <Link to={`/workflow/hod/review/${r.id}`} className="text-primary-600 hover:text-primary-700 text-xs font-medium flex items-center gap-1">
                      Review <MdChevronRight />
                    </Link>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
