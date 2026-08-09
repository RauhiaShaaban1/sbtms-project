import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts'
import { MdBarChart, MdFileDownload, MdTableChart, MdTrendingUp } from 'react-icons/md'
import { reportService } from '../../services'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ProgressBar from '../../components/common/ProgressBar'
import Badge from '../../components/common/Badge'
import toast from 'react-hot-toast'

const fmt = (n) => `TZS ${Number(n || 0).toLocaleString()}`

export default function ReportsDashboard() {
  const [summary, setSummary]   = useState(null)
  const [monthly, setMonthly]   = useState([])
  const [budget, setBudget]     = useState([])
  const [loading, setLoading]   = useState(true)
  const [exporting, setExporting] = useState('')

  useEffect(() => {
    const load = async () => {
      try {
        const [s, m, b] = await Promise.all([
          reportService.summary(),
          reportService.monthly(),
          reportService.budgetChart(),
        ])
        setSummary(s.data); setMonthly(m.data); setBudget(b.data)
      } catch {}
      setLoading(false)
    }; load()
  }, [])

  const handleExport = async (type) => {
    setExporting(type)
    try {
      const res = type === 'pdf' ? await reportService.exportPDF() : await reportService.exportExcel()
      const ext  = type === 'pdf' ? 'pdf' : 'xlsx'
      const mime = type === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      const url  = window.URL.createObjectURL(new Blob([res.data], { type: mime }))
      const a    = document.createElement('a'); a.href = url
      a.download = `sbtms_report.${ext}`; a.click()
      window.URL.revokeObjectURL(url)
      toast.success(`${type.toUpperCase()} exported successfully!`)
    } catch { toast.error('Export failed.') }
    setExporting('')
  }

  if (loading) return <LoadingSpinner text="Loading reports..." />

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MdBarChart className="text-primary-500" /> Financial Reports
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Overview of all budget allocations, expenses and balances</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => handleExport('pdf')} disabled={exporting === 'pdf'}
            className="btn-danger text-sm">
            <MdFileDownload /> {exporting === 'pdf' ? 'Exporting...' : 'Export PDF'}
          </button>
          <button onClick={() => handleExport('excel')} disabled={exporting === 'excel'}
            className="btn-success text-sm">
            <MdTableChart /> {exporting === 'excel' ? 'Exporting...' : 'Export Excel'}
          </button>
        </div>
      </div>

      {/* Totals */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'Total Allocated', value: fmt(summary.totals.total_allocated),  color: 'text-primary-600' },
            { label: 'Total Expenses',  value: fmt(summary.totals.total_expenses),   color: 'text-red-600' },
            { label: 'Total Requests',  value: summary.totals.total_requests,        color: 'text-slate-700' },
            { label: 'Approved',        value: summary.totals.approved_requests,     color: 'text-emerald-600' },
            { label: 'Pending',         value: summary.totals.pending_requests,      color: 'text-amber-600' },
            { label: 'Rejected',        value: summary.totals.rejected_requests,     color: 'text-red-500' },
          ].map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }} className="card text-center p-4">
              <p className="text-xs text-slate-400 mb-1">{s.label}</p>
              <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
            </motion.div>
          ))}
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }} className="card">
          <h3 className="font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
            <MdTrendingUp className="text-primary-500" /> Monthly Expenses
          </h3>
          {monthly.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={monthly}>
                <defs>
                  <linearGradient id="mg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={v => `TZS ${Number(v).toLocaleString()}`} />
                <Area type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={2} fill="url(#mg)" name="Expenses" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }} className="card">
          <h3 className="font-semibold text-slate-800 dark:text-white mb-4">Budget vs Expenses</h3>
          {budget.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={budget.slice(0, 6)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={v => `TZS ${Number(v).toLocaleString()}`} />
                <Legend />
                <Bar dataKey="allocated" name="Allocated" fill="#6366f1" radius={[4,4,0,0]} />
                <Bar dataKey="used"      name="Used"      fill="#ef4444" radius={[4,4,0,0]} />
                <Bar dataKey="remaining" name="Remaining" fill="#10b981" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>
      </div>

      {/* Activity breakdown table */}
      {summary && summary.activities.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="card">
          <h3 className="font-semibold text-slate-800 dark:text-white mb-4">Activity Budget Breakdown</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-dark-700">
                <tr>
                  <th className="table-header text-left">Activity</th>
                  <th className="table-header text-right">Allocated (TZS)</th>
                  <th className="table-header text-right">Expenses (TZS)</th>
                  <th className="table-header text-right">Remaining (TZS)</th>
                  <th className="table-header text-left">Usage</th>
                  <th className="table-header text-left">Status</th>
                  <th className="table-header text-left">Locked</th>
                </tr>
              </thead>
              <tbody>
                {summary.activities.map((a, i) => (
                  <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-dark-700/50 transition-colors">
                    <td className="table-cell font-medium">{a.name}</td>
                    <td className="table-cell text-right">{Number(a.allocated_budget).toLocaleString()}</td>
                    <td className="table-cell text-right text-red-600">{Number(a.total_expenses).toLocaleString()}</td>
                    <td className="table-cell text-right text-emerald-600 font-semibold">{Number(a.remaining_balance).toLocaleString()}</td>
                    <td className="table-cell w-32">
                      <ProgressBar value={a.usage_percentage} showLabel={false} />
                      <p className="text-xs text-slate-400 mt-0.5">{a.usage_percentage}%</p>
                    </td>
                    <td className="table-cell"><Badge status={a.status} /></td>
                    <td className="table-cell text-xs">
                      {a.is_balance_locked
                        ? <span className="text-amber-600 font-medium">🔒 Locked</span>
                        : <span className="text-slate-400">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </div>
  )
}
