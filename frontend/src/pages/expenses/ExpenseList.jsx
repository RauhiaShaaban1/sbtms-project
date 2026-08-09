import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { MdAttachMoney, MdSearch, MdFilterList } from 'react-icons/md'
import { expenseService, activityService } from '../../services'
import LoadingSpinner from '../../components/common/LoadingSpinner'

const fmt = (n) => `TZS ${Number(n || 0).toLocaleString()}`

export default function ExpenseList() {
  const [expenses, setExpenses]     = useState([])
  const [activities, setActivities] = useState([])
  const [loading, setLoading]       = useState(true)
  const [search, setSearch]         = useState('')
  const [activityId, setActivityId] = useState('')

  useEffect(() => {
    activityService.getAll().then(r => setActivities(r.data.results || r.data)).catch(() => {})
  }, [])

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const params = {}
        if (activityId) params.activity = activityId
        if (search) params.search = search
        const r = await expenseService.getAll(params)
        setExpenses(r.data.results || r.data)
      } catch {}
      setLoading(false)
    }; load()
  }, [search, activityId])

  const total = expenses.reduce((s, e) => s + Number(e.amount), 0)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MdAttachMoney className="text-primary-500" /> Expenses
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">{expenses.length} expenses · Total: {fmt(total)}</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search expenses..." className="input-field pl-10" />
        </div>
        <select value={activityId} onChange={e => setActivityId(e.target.value)} className="input-field sm:w-56">
          <option value="">All Activities</option>
          {activities.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>

      {/* Summary card */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Total Expenses', value: fmt(total), color: 'text-red-600' },
          { label: 'Total Records',  value: expenses.length, color: 'text-primary-600' },
          { label: 'Avg. per Expense', value: fmt(expenses.length ? total / expenses.length : 0), color: 'text-slate-700' },
        ].map((s, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }} className="card text-center">
            <p className="text-xs text-slate-400 mb-1">{s.label}</p>
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
          </motion.div>
        ))}
      </div>

      {loading ? <LoadingSpinner text="Loading expenses..." /> : (
        expenses.length === 0 ? (
          <div className="card text-center py-16">
            <MdAttachMoney className="text-5xl text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">No expenses recorded yet.</p>
          </div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-dark-700">
                  <tr>
                    <th className="table-header text-left">#</th>
                    <th className="table-header text-left">Activity</th>
                    <th className="table-header text-right">Amount (TZS)</th>
                    <th className="table-header text-left">Description</th>
                    <th className="table-header text-left">Approved By</th>
                    <th className="table-header text-left">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((e, i) => (
                    <motion.tr key={e.id}
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.03 }}
                      className="hover:bg-slate-50 dark:hover:bg-dark-700/50 transition-colors">
                      <td className="table-cell text-slate-400">{i + 1}</td>
                      <td className="table-cell font-medium text-slate-700 dark:text-slate-300">{e.activity?.name}</td>
                      <td className="table-cell text-right font-semibold text-red-600">{Number(e.amount).toLocaleString()}</td>
                      <td className="table-cell text-slate-500 max-w-xs">
                        <p className="truncate max-w-[200px]">{e.description}</p>
                      </td>
                      <td className="table-cell text-slate-500 text-xs">
                        {e.approved_by?.first_name} {e.approved_by?.last_name}
                      </td>
                      <td className="table-cell text-slate-400 text-xs whitespace-nowrap">
                        {new Date(e.created_at).toLocaleDateString()}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 dark:bg-dark-700 border-t border-slate-200 dark:border-dark-600">
                  <tr>
                    <td colSpan={2} className="px-4 py-3 text-sm font-semibold text-slate-700 dark:text-white">Total</td>
                    <td className="px-4 py-3 text-right font-bold text-red-600">{Number(total).toLocaleString()}</td>
                    <td colSpan={3} />
                  </tr>
                </tfoot>
              </table>
            </div>
          </motion.div>
        )
      )}
    </div>
  )
}
