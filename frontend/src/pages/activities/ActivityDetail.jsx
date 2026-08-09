import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MdArrowBack, MdEdit, MdDelete, MdLock, MdAddCircle, MdAttachMoney, MdCalendarToday } from 'react-icons/md'
import { useAuth } from '../../context/AuthContext'
import { activityService, expenseService } from '../../services'
import Badge from '../../components/common/Badge'
import ProgressBar from '../../components/common/ProgressBar'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import toast from 'react-hot-toast'

const fmt = (n) => `TZS ${Number(n || 0).toLocaleString()}`

export default function ActivityDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [activity, setActivity] = useState(null)
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [a, e] = await Promise.all([
          activityService.getById(id),
          expenseService.getAll({ activity: id }),
        ])
        setActivity(a.data)
        setExpenses(e.data.results || e.data)
      } catch { toast.error('Failed to load activity') }
      setLoading(false)
    }; load()
  }, [id])

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this activity?')) return
    try {
      await activityService.delete(id)
      toast.success('Activity deleted.')
      navigate('/activities')
    } catch { toast.error('Failed to delete activity.') }
  }

  const handleLock = async () => {
    if (!confirm('Lock the remaining balance for this activity?')) return
    try {
      await activityService.lock(id)
      toast.success('Balance locked successfully.')
      setActivity(a => ({ ...a, is_balance_locked: true }))
    } catch { toast.error('Failed to lock balance.') }
  }

  const handleReview = async (action) => {
    const needsComment = action !== 'approve'
    const comment = window.prompt(
      needsComment ? 'Enter feedback for the activity owner:' : 'Optional approval comment:',
      ''
    )
    if (comment === null) return
    if (needsComment && !comment.trim()) {
      toast.error('Feedback is required for this action.')
      return
    }
    try {
      const res = await activityService.review(id, { action, comment })
      setActivity(res.data)
      const label = { approve: 'approved', reject: 'rejected', return: 'returned' }[action]
      toast.success(`Activity ${label}.`)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Review action failed.')
    }
  }

  if (loading) return <LoadingSpinner text="Loading activity details..." />
  if (!activity) return <div className="text-center py-16 text-slate-400">Activity not found.</div>

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4 flex-wrap">
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-dark-700 transition-colors">
          <MdArrowBack className="text-xl text-slate-600 dark:text-slate-300" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{activity.name}</h1>
            <Badge status={activity.status} />
            {activity.is_balance_locked && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                <MdLock className="text-xs" /> Balance Locked
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-0.5">
            Created by {activity.created_by?.first_name} {activity.created_by?.last_name}
          </p>
        </div>
        {(user?.role === 'admin' || (activity.created_by?.id === user?.id && ['draft', 'returned'].includes(activity.status))) && (
          <div className="flex items-center gap-2">
            <Link to={`/activities/${id}/edit`} className="btn-secondary text-sm">
              <MdEdit /> Edit
            </Link>
            {user?.role === 'admin' && ['submitted', 'pending_approval', 'returned'].includes(activity.status) && (
              <>
                <button onClick={() => handleReview('approve')} className="btn-primary text-sm bg-emerald-600 hover:bg-emerald-700">
                  Approve
                </button>
                <button onClick={() => handleReview('return')} className="btn-secondary text-sm">
                  Return
                </button>
                <button onClick={() => handleReview('reject')} className="btn-danger text-sm">
                  Reject
                </button>
              </>
            )}
            {!activity.is_balance_locked && activity.status === 'completed' && (
              <button onClick={handleLock} className="btn-primary text-sm bg-amber-500 hover:bg-amber-600">
                <MdLock /> Lock Balance
              </button>
            )}
            {user?.role === 'admin' && (
              <button onClick={handleDelete} className="btn-danger text-sm">
                <MdDelete /> Delete
              </button>
            )}
          </div>
        )}
      </div>

      {activity.review_comment && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
          <p className="font-medium text-amber-800">Review Feedback</p>
          <p className="text-sm text-amber-700 mt-1">{activity.review_comment}</p>
        </div>
      )}

      {/* Lock alert */}
      {activity.is_balance_locked && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-3">
          <MdLock className="text-amber-500 text-xl flex-shrink-0" />
          <div>
            <p className="font-medium text-amber-800">Remaining balance locked pending approval.</p>
            <p className="text-sm text-amber-700 mt-0.5">New fund requests require additional approval from Finance/Admin.</p>
          </div>
        </motion.div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Allocated Budget', value: fmt(activity.allocated_budget), color: 'bg-primary-500' },
          { label: 'Total Expenses',   value: fmt(activity.total_approved_expenses), color: 'bg-red-500' },
          { label: 'Remaining Balance',value: fmt(activity.remaining_balance), color: 'bg-emerald-500' },
        ].map((s, i) => (
          <div key={i} className="card">
            <div className={`w-2 h-8 rounded-full ${s.color} mb-3`} />
            <p className="text-xs text-slate-500 mb-1">{s.label}</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Budget usage */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-slate-800 dark:text-white">Budget Usage</h3>
          <span className={`text-sm font-bold ${activity.usage_percentage >= 90 ? 'text-red-600' : activity.usage_percentage >= 70 ? 'text-amber-600' : 'text-emerald-600'}`}>
            {activity.usage_percentage}%
          </span>
        </div>
        <ProgressBar value={activity.usage_percentage} showLabel={false} />
        <div className="flex justify-between text-xs text-slate-400 mt-2">
          <span>0%</span>
          <span className={activity.usage_percentage >= 90 ? 'text-red-500 font-medium' : ''}>
            {activity.usage_percentage >= 90 ? '⚠ Budget nearly exhausted!' : 'Budget available'}
          </span>
          <span>100%</span>
        </div>
      </div>

      {/* Description & dates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="font-semibold text-slate-800 dark:text-white mb-3">Description</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {activity.description || 'No description provided.'}
          </p>
        </div>
        <div className="card">
          <h3 className="font-semibold text-slate-800 dark:text-white mb-3 flex items-center gap-2"><MdCalendarToday className="text-primary-500" /> Schedule</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-500">Start Date:</span><span className="font-medium">{new Date(activity.start_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">End Date:</span><span className="font-medium">{new Date(activity.end_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Created:</span><span className="font-medium">{new Date(activity.created_at).toLocaleDateString()}</span></div>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-3 flex-wrap">
        {activity.status === 'approved' ? (
          <Link to="/requests/new" className="btn-primary text-sm">
            <MdAddCircle /> Request Funds for This Activity
          </Link>
        ) : (
          <button type="button" disabled className="btn-secondary text-sm opacity-60 cursor-not-allowed">
            <MdAddCircle /> Request Funds After Approval
          </button>
        )}
        <Link to={`/expenses?activity=${id}`} className="btn-secondary text-sm">
          <MdAttachMoney /> View Expenses
        </Link>
      </div>

      {/* Expenses table */}
      <div className="card">
        <h3 className="font-semibold text-slate-800 dark:text-white mb-4">Expense History</h3>
        {expenses.length === 0 ? (
          <p className="text-center py-8 text-slate-400 text-sm">No expenses recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 dark:border-dark-700">
                  <th className="table-header text-left">#</th>
                  <th className="table-header text-left">Description</th>
                  <th className="table-header text-right">Amount (TZS)</th>
                  <th className="table-header text-left">Approved By</th>
                  <th className="table-header text-left">Date</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((e, i) => (
                  <tr key={e.id} className="hover:bg-slate-50 dark:hover:bg-dark-700/50 transition-colors">
                    <td className="table-cell text-slate-400">{i + 1}</td>
                    <td className="table-cell font-medium">{e.description}</td>
                    <td className="table-cell text-right font-semibold text-slate-700">{Number(e.amount).toLocaleString()}</td>
                    <td className="table-cell text-slate-500">{e.approved_by?.first_name} {e.approved_by?.last_name}</td>
                    <td className="table-cell text-slate-400 text-xs">{new Date(e.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
