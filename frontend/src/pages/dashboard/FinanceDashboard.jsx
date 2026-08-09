import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { MdAttachMoney, MdPendingActions, MdCheckCircle, MdCancel, MdEventNote, MdArrowForward, MdAccountBalance } from 'react-icons/md'
import StatCard from '../../components/common/StatCard'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import Badge from '../../components/common/Badge'
import StatusBadge from '../../components/common/StatusBadge'
import { dashboardService, reportService, requestService, workflowService } from '../../services'

const fmt = (n) => `TZS ${Number(n || 0).toLocaleString()}`

export default function FinanceDashboard() {
  const [stats, setStats]         = useState(null)
  const [wfStats, setWfStats]     = useState(null)
  const [budget, setBudget]       = useState([])
  const [pending, setPending]     = useState([])
  const [loading, setLoading]     = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [s, b, p, wf] = await Promise.all([
          dashboardService.stats(),
          reportService.budgetChart(),
          requestService.pending(),
          workflowService.financeDash(),
        ])
        setStats(s.data); setBudget(b.data.slice(0,6)); setPending((p.data.results || p.data).slice(0,5))
        setWfStats(wf.data)
      } catch {}
      setLoading(false)
    }; load()
  }, [])

  if (loading) return <LoadingSpinner text="Loading..." />

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Finance Dashboard</h1>
        <p className="text-sm text-slate-500 mt-0.5">Review and manage fund requests & budget oversight</p>
      </div>

      {/* Workflow-based Budget Stats */}
      {wfStats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { title: 'Pending Budget Requests', value: wfStats.pending_budget_requests, icon: MdPendingActions, color: 'purple' },
            { title: 'Approved Budgets',        value: wfStats.approved_budgets,        icon: MdCheckCircle,    color: 'emerald' },
            { title: 'Rejected Budgets',        value: wfStats.rejected_budgets,        icon: MdCancel,         color: 'red' },
            { title: 'Total Budget Allocated',  value: fmt(wfStats.total_budget_allocated), icon: MdAccountBalance, color: 'indigo' },
          ].map((c, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
              <StatCard {...c} />
            </motion.div>
          ))}
        </div>
      )}

      {/* Quick Link to Finance Queue */}
      <Link to="/workflow/finance/queue"
        className="flex items-center justify-between p-4 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800/30 rounded-2xl hover:shadow-md transition-shadow group">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-500 rounded-xl flex items-center justify-center">
            <MdAccountBalance className="text-white text-xl" />
          </div>
          <div>
            <p className="font-semibold text-purple-800 dark:text-purple-300">Open Budget Allocation Queue</p>
            <p className="text-xs text-purple-500">{wfStats?.pending_budget_requests || 0} requests waiting for your decision</p>
          </div>
        </div>
        <MdArrowForward className="text-purple-500 group-hover:translate-x-1 transition-transform" />
      </Link>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { title: 'Total Budget',       value: fmt(stats?.total_budget),       icon: MdAttachMoney,    color: 'indigo' },
          { title: 'Total Expenses',     value: fmt(stats?.total_expenses),     icon: MdAccountBalance, color: 'red' },
          { title: 'Remaining Balance',  value: fmt(stats?.remaining_balance),  icon: MdCheckCircle,    color: 'emerald' },
          { title: 'Pending Requests',   value: stats?.pending_requests  || 0,  icon: MdPendingActions, color: 'amber' },
        ].map((c, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
            <StatCard {...c} />
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }} className="card">
          <h3 className="font-semibold text-slate-800 dark:text-white mb-4">Budget Overview by Activity</h3>
          {budget.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={budget}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={v => `TZS ${Number(v).toLocaleString()}`} />
                <Legend />
                <Bar dataKey="allocated" name="Allocated" fill="#6366f1" radius={[4,4,0,0]} />
                <Bar dataKey="used"      name="Used"      fill="#ef4444" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 }} className="card">
          <h3 className="font-semibold text-slate-800 dark:text-white mb-4">Request Summary</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={[
                  { name: 'Approved', value: stats?.approved_requests || 0 },
                  { name: 'Pending',  value: stats?.pending_requests  || 0 },
                  { name: 'Rejected', value: stats?.rejected_requests || 0 },
                ]}
                cx="50%" cy="50%" outerRadius={90} dataKey="value" paddingAngle={3}
              >
                {['#10b981','#f59e0b','#ef4444'].map((c, i) => <Cell key={i} fill={c} />)}
              </Pie>
              <Tooltip /><Legend iconType="circle" iconSize={8} />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }} className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-800 dark:text-white">Pending Requests to Review</h3>
          <Link to="/requests/pending" className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1">View all <MdArrowForward /></Link>
        </div>
        {pending.length === 0 ? (
          <p className="text-center py-8 text-slate-400 text-sm">No pending requests 🎉</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 dark:border-dark-700">
                  <th className="table-header text-left">Requester</th>
                  <th className="table-header text-left">Activity</th>
                  <th className="table-header text-right">Amount (TZS)</th>
                  <th className="table-header text-left">Purpose</th>
                  <th className="table-header text-left">Date</th>
                </tr>
              </thead>
              <tbody>
                {pending.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-dark-700/50 transition-colors">
                    <td className="table-cell font-medium">{r.requester?.first_name} {r.requester?.last_name}</td>
                    <td className="table-cell text-slate-500">{r.activity?.name}</td>
                    <td className="table-cell text-right font-semibold">{Number(r.amount).toLocaleString()}</td>
                    <td className="table-cell text-slate-500 max-w-xs truncate">{r.purpose}</td>
                    <td className="table-cell text-slate-400 text-xs">{new Date(r.created_at).toLocaleDateString()}</td>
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
