import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MdAdd, MdSearch, MdFilterList, MdEventNote, MdLock } from 'react-icons/md'
import { useAuth } from '../../context/AuthContext'
import { activityService } from '../../services'
import Badge from '../../components/common/Badge'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ProgressBar from '../../components/common/ProgressBar'

const fmt = (n) => `TZS ${Number(n || 0).toLocaleString()}`

export default function ActivityList() {
  const { user } = useAuth()
  const [activities, setActivities] = useState([])
  const [loading, setLoading]       = useState(true)
  const [search, setSearch]         = useState('')
  const [status, setStatus]         = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const params = {}
      if (search) params.search = search
      if (status) params.status = status
      const res = await activityService.getAll(params)
      setActivities(res.data.results || res.data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { load() }, [search, status])

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Activities</h1>
          <p className="text-sm text-slate-500 mt-0.5">{activities.length} activities found</p>
        </div>
        {user?.role !== 'finance' && (
          <Link to="/activities/new" className="btn-primary text-sm">
            <MdAdd /> New Activity
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search activities..."
            className="input-field pl-10"
          />
        </div>
        <select value={status} onChange={e => setStatus(e.target.value)} className="input-field sm:w-48">
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="submitted">Submitted</option>
          <option value="pending_approval">Pending Approval</option>
          <option value="approved">Approved</option>
          <option value="returned">Returned</option>
          <option value="rejected">Rejected</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Grid */}
      {loading ? <LoadingSpinner text="Loading activities..." /> : (
        activities.length === 0 ? (
          <div className="card text-center py-16">
            <MdEventNote className="text-5xl text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">No activities found</p>
            <p className="text-slate-400 text-sm mt-1">
              {user?.role !== 'finance' ? 'Create the first activity to get started.' : 'No activities have been created yet.'}
            </p>
            {user?.role !== 'finance' && (
              <Link to="/activities/new" className="btn-primary text-sm mt-4 inline-flex">
                <MdAdd /> Create Activity
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {activities.map((a, i) => (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
              >
                <Link to={`/activities/${a.id}`}
                  className="card card-hover block hover:border-primary-200 border border-transparent group">
                  {/* Card header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center flex-shrink-0">
                      <MdEventNote className="text-white text-xl" />
                    </div>
                    <div className="flex items-center gap-2">
                      {a.is_balance_locked && <MdLock className="text-amber-500 text-sm" title="Balance Locked" />}
                      <Badge status={a.status} />
                    </div>
                  </div>

                  <h3 className="font-semibold text-slate-800 dark:text-white mb-1 group-hover:text-primary-600 transition-colors line-clamp-1">{a.name}</h3>
                  <p className="text-xs text-slate-500 mb-4 line-clamp-2">{a.description || 'No description provided.'}</p>

                  {/* Budget info */}
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Allocated</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300">{fmt(a.allocated_budget)}</span>
                    </div>
                    <ProgressBar value={a.usage_percentage} showLabel />
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Remaining</span>
                      <span className="font-semibold text-emerald-600">{fmt(a.remaining_balance)}</span>
                    </div>
                  </div>

                  {/* Dates */}
                  <div className="flex justify-between text-xs text-slate-400 pt-3 border-t border-slate-100 dark:border-dark-700">
                    <span>{new Date(a.start_date).toLocaleDateString()}</span>
                    <span>→</span>
                    <span>{new Date(a.end_date).toLocaleDateString()}</span>
                  </div>

                  {a.is_balance_locked && (
                    <div className="mt-3 p-2 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-2">
                      <MdLock className="text-amber-500 text-sm flex-shrink-0" />
                      <p className="text-xs text-amber-700">Remaining balance locked pending approval.</p>
                    </div>
                  )}
                </Link>
              </motion.div>
            ))}
          </div>
        )
      )}
    </div>
  )
}
