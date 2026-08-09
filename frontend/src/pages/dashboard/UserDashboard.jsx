import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  MdAddCircle, MdHistory, MdEventNote, MdCheckCircle,
  MdPendingActions, MdCancel, MdAccountBalance, MdArrowForward,
} from 'react-icons/md'
import StatCard from '../../components/common/StatCard'
import Badge from '../../components/common/Badge'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import StatusBadge from '../../components/common/StatusBadge'
import { workflowService } from '../../services'
import { useAuth } from '../../context/AuthContext'

const fmt = (n) => `TZS ${Number(n || 0).toLocaleString()}`

export default function UserDashboard() {
  const { user } = useAuth()
  const [dashStats, setDashStats] = useState(null)
  const [myRequests, setMyRequests] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [statsRes, reqRes] = await Promise.all([
          workflowService.applicantDash(),
          workflowService.getRequests({ ordering: '-created_at' }),
        ])
        setDashStats(statsRes.data)
        setMyRequests((reqRes.data.results || reqRes.data).slice(0, 6))
      } catch {}
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <LoadingSpinner text="Loading your dashboard..." />

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Welcome, {user?.first_name}! 👋</h1>
          <p className="text-sm text-slate-500 mt-0.5">Here's an overview of your activity requests and their progress</p>
        </div>
        <Link to="/workflow/submit" className="btn-primary text-sm flex items-center gap-2">
          <MdAddCircle /> New Activity Request
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { title: 'Total Requests',    value: dashStats?.total_requests    || 0, icon: MdHistory,        color: 'indigo' },
          { title: 'Pending',           value: dashStats?.pending_requests   || 0, icon: MdPendingActions, color: 'amber' },
          { title: 'Approved',          value: dashStats?.approved_requests  || 0, icon: MdCheckCircle,    color: 'emerald' },
          { title: 'Rejected',          value: dashStats?.rejected_requests  || 0, icon: MdCancel,         color: 'red' },
        ].map((c, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
            <StatCard {...c} />
          </motion.div>
        ))}
      </div>

      {/* Budget Allocated Banner */}
      {dashStats?.budget_allocated > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-gradient-to-r from-emerald-500 to-teal-500 rounded-2xl p-5 text-white shadow-lg"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <MdAccountBalance className="text-2xl" />
            </div>
            <div>
              <p className="text-sm text-white/80 font-medium">Total Budget Allocated to Your Activities</p>
              <p className="text-2xl font-bold">{fmt(dashStats.budget_allocated)}</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Recent Requests */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="card"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-800 dark:text-white flex items-center gap-2">
            <MdHistory className="text-primary-500" /> My Activity Requests
          </h3>
          <Link to="/workflow/my-requests" className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1">
            View all <MdArrowForward />
          </Link>
        </div>

        {myRequests.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-slate-400 text-sm mb-3">You haven't submitted any activity requests yet.</p>
            <Link to="/workflow/submit" className="btn-primary text-sm inline-flex items-center gap-2">
              <MdAddCircle /> Submit First Request
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-dark-700">
                  <th className="table-header text-left">Title</th>
                  <th className="table-header text-left hidden sm:table-cell">Expected Date</th>
                  <th className="table-header text-right hidden md:table-cell">Estimated Budget</th>
                  <th className="table-header text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {myRequests.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-dark-700/50 transition-colors">
                    <td className="table-cell">
                      <Link to={`/workflow/requests/${r.id}`} className="font-medium text-slate-700 dark:text-slate-300 hover:text-primary-600 transition-colors">
                        {r.title}
                      </Link>
                    </td>
                    <td className="table-cell text-slate-500 hidden sm:table-cell">
                      {r.expected_date ? new Date(r.expected_date).toLocaleDateString('en-GB') : '—'}
                    </td>
                    <td className="table-cell text-right font-semibold hidden md:table-cell">
                      {fmt(r.estimated_budget)}
                    </td>
                    <td className="table-cell">
                      <StatusBadge status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  )
}
