import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import {
  MdAttachMoney, MdTrendingUp, MdAccountBalance, MdPendingActions,
  MdCheckCircle, MdCancel, MdEventNote, MdPeople, MdArrowForward, MdLock
} from 'react-icons/md'
import StatCard from '../../components/common/StatCard'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import Badge from '../../components/common/Badge'
import ProgressBar from '../../components/common/ProgressBar'
import { dashboardService, reportService, requestService, workflowService } from '../../services'

const COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

const fmt = (n) => `TZS ${Number(n || 0).toLocaleString()}`

export default function AdminDashboard() {
  const [stats, setStats]       = useState(null)
  const [monthly, setMonthly]   = useState([])
  const [budgetChart, setBudget] = useState([])
  const [pending, setPending]   = useState([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [s, m, b, wf] = await Promise.all([
          dashboardService.stats(),
          reportService.monthly(),
          reportService.budgetChart(),
          workflowService.adminWorkflowDash(),
        ])
        setStats(s.data)
        setMonthly(m.data)
        setBudget(b.data.slice(0, 6))
        setPending(wf.data)
      } catch {}
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <LoadingSpinner text="Loading dashboard..." />

  const pieData = [
    { name: 'Approved', value: stats?.approved_requests || 0 },
    { name: 'Pending',  value: stats?.pending_requests  || 0 },
    { name: 'Rejected', value: stats?.rejected_requests || 0 },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Admin Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">SUZA Budget Tracking & Management System Overview</p>
        </div>
        <Link to="/workflow/admin/queue" className="btn-primary text-sm">
          <MdPendingActions /> Review Queue
        </Link>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { title: 'Total Budget',       value: fmt(stats?.total_budget),      icon: MdAttachMoney,    color: 'indigo',  subtitle: 'All allocated budgets' },
          { title: 'Total Expenses',     value: fmt(stats?.total_expenses),    icon: MdTrendingUp,     color: 'red',     subtitle: `${stats?.budget_usage_percent || 0}% of budget used` },
          { title: 'Remaining Balance',  value: fmt(stats?.remaining_balance), icon: MdAccountBalance, color: 'emerald', subtitle: 'Available across all activities' },
          { title: 'Total Activities',   value: stats?.total_activities || 0,  icon: MdEventNote,      color: 'blue',    subtitle: `${stats?.active_activities || 0} active` },
        ].map((c, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
            <StatCard {...c} />
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { title: 'Pending Requests',  value: stats?.pending_requests  || 0, icon: MdPendingActions, color: 'amber' },
          { title: 'Approved Requests', value: stats?.approved_requests || 0, icon: MdCheckCircle,    color: 'emerald' },
          { title: 'Rejected Requests', value: stats?.rejected_requests || 0, icon: MdCancel,         color: 'red' },
          { title: 'Total Users',       value: stats?.total_users       || 0, icon: MdPeople,         color: 'purple' },
        ].map((c, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.1 }}>
            <StatCard {...c} />
          </motion.div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly expenses */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 }}
          className="card lg:col-span-2">
          <h3 className="font-semibold text-slate-800 dark:text-white mb-4">Monthly Expenses</h3>
          {monthly.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">No expense data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={monthly}>
                <defs>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={v => [`TZS ${Number(v).toLocaleString()}`, 'Expenses']} />
                <Area type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={2} fill="url(#expGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Requests pie */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7 }}
          className="card">
          <h3 className="font-semibold text-slate-800 dark:text-white mb-4">Request Status</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                {pieData.map((_, i) => <Cell key={i} fill={['#10b981','#f59e0b','#ef4444'][i]} />)}
              </Pie>
              <Tooltip />
              <Legend iconType="circle" iconSize={8} />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Budget by activity */}
      {budgetChart.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="card">
          <h3 className="font-semibold text-slate-800 dark:text-white mb-4">Budget vs Expenses by Activity</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={budgetChart} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={v => `TZS ${Number(v).toLocaleString()}`} />
              <Legend />
              <Bar dataKey="allocated" name="Allocated" fill="#6366f1" radius={[4,4,0,0]} />
              <Bar dataKey="used"      name="Used"      fill="#0ea5e9" radius={[4,4,0,0]} />
              <Bar dataKey="remaining" name="Remaining" fill="#10b981" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      )}

      {/* Workflow Queue Summary */}
      {pending && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800 dark:text-white">Workflow Queue Summary</h3>
            <Link to="/workflow/all-requests" className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1">
              View all <MdArrowForward />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {[
              { label: 'Pending Admin Review', value: pending.pending_admin_review, link: '/workflow/admin/queue', color: 'text-blue-600 bg-blue-50' },
              { label: 'Sent to HOD', value: pending.sent_to_hod, link: '/workflow/hod/queue', color: 'text-violet-600 bg-violet-50' },
              { label: 'HOD Approved', value: pending.approved_by_hod, link: '/workflow/admin/ermax-queue', color: 'text-emerald-600 bg-emerald-50' },
              { label: 'With ERMAX', value: pending.sent_to_ermax, link: '/workflow/admin/ermax-queue', color: 'text-cyan-600 bg-cyan-50' },
              { label: 'Awaiting Payment', value: pending.returned_from_ermax, link: '/workflow/admin/payments', color: 'text-teal-600 bg-teal-50' },
              { label: 'Payment Generated', value: pending.payment_generated, link: '/workflow/admin/payments', color: 'text-lime-600 bg-lime-50' },
              { label: 'Completed', value: pending.completed, link: '/workflow/all-requests', color: 'text-slate-600 bg-slate-50' },
              { label: 'Rejected Total', value: pending.rejected_total, link: '/workflow/all-requests', color: 'text-red-600 bg-red-50' },
            ].map(item => (
              <Link key={item.label} to={item.link} className={`p-3 rounded-xl border ${item.color} hover:opacity-80 transition-opacity`}>
                <p className="text-2xl font-bold">{item.value ?? 0}</p>
                <p className="text-xs mt-1 font-medium">{item.label}</p>
              </Link>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}
