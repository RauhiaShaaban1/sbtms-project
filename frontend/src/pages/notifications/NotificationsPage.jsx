import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MdNotifications, MdSearch, MdDoneAll, MdDeleteSweep, MdDelete,
  MdCheckCircle, MdRefresh, MdFilterList, MdOpenInNew, MdInbox,
} from 'react-icons/md'
import { formatDistanceToNow, format } from 'date-fns'
import toast from 'react-hot-toast'
import { notificationService } from '../../services'

const TYPE_COLOR = {
  success: 'text-emerald-500',
  error:   'text-red-500',
  warning: 'text-amber-500',
  info:    'text-blue-500',
}
const TYPE_BG = {
  success: 'bg-emerald-50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-800/30',
  error:   'bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-red-800/30',
  warning: 'bg-amber-50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-800/30',
  info:    'bg-blue-50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-800/30',
}

export default function NotificationsPage() {
  const navigate = useNavigate()

  const [notifications, setNotifications] = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [filterRead, setFilterRead] = useState('') // '', 'unread', 'read'
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo]     = useState('')
  const [page, setPage]         = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [unreadCount, setUnreadCount] = useState(0)
  const [deleting, setDeleting] = useState(false)
  const searchTimer = useRef(null)
  const PAGE_SIZE = 20

  const loadNotifications = useCallback(async (p = page) => {
    setLoading(true)
    try {
      const params = { page: p, page_size: PAGE_SIZE }
      if (search)     params.search   = search
      if (dateFrom)   params.date_from = dateFrom
      if (dateTo)     params.date_to   = dateTo
      if (filterRead === 'read')   params.is_read = 'true'
      if (filterRead === 'unread') params.is_read = 'false'

      const [nRes, cRes] = await Promise.all([
        notificationService.getAll(params),
        notificationService.unreadCount(),
      ])
      const data = nRes.data
      setNotifications(data.results ?? data)
      setTotalCount(data.count ?? (data.results?.length ?? data.length))
      setUnreadCount(cRes.data.unread_count)
    } catch {
      toast.error('Failed to load notifications.')
    } finally {
      setLoading(false)
    }
  }, [page, search, filterRead, dateFrom, dateTo])

  useEffect(() => { loadNotifications() }, [loadNotifications])

  // Debounce search
  const handleSearchChange = (val) => {
    setSearch(val)
    setPage(1)
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => loadNotifications(1), 400)
  }

  const handleMarkRead = async (n) => {
    if (n.is_read) {
      if (n.link) navigate(n.link)
      return
    }
    try {
      await notificationService.markRead(n.id)
      setNotifications(prev => prev.map(x => x.id === n.id ? { ...x, is_read: true } : x))
      setUnreadCount(c => Math.max(0, c - 1))
    } catch {}
    if (n.link) navigate(n.link)
  }

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead()
      setNotifications(prev => prev.map(x => ({ ...x, is_read: true })))
      setUnreadCount(0)
      toast.success('All notifications marked as read.')
    } catch {
      toast.error('Failed to mark all as read.')
    }
  }

  const handleDelete = async (n, e) => {
    e.stopPropagation()
    try {
      await notificationService.deleteOne(n.id)
      setNotifications(prev => prev.filter(x => x.id !== n.id))
      setTotalCount(c => c - 1)
      if (!n.is_read) setUnreadCount(c => Math.max(0, c - 1))
      toast.success('Notification deleted.')
    } catch {
      toast.error('Failed to delete notification.')
    }
  }

  const handleDeleteAllRead = async () => {
    if (!confirm('Delete all read notifications? This cannot be undone.')) return
    setDeleting(true)
    try {
      const res = await notificationService.deleteAllRead()
      toast.success(`Deleted ${res.data.deleted} read notification${res.data.deleted !== 1 ? 's' : ''}.`)
      loadNotifications(1)
      setPage(1)
    } catch {
      toast.error('Failed to delete read notifications.')
    } finally {
      setDeleting(false)
    }
  }

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MdNotifications className="text-primary-500" />
            Notifications
          </h1>
          <p className="text-sm text-slate-500 dark:text-dark-400 mt-0.5">
            {unreadCount > 0 ? (
              <span className="text-primary-600 font-medium">{unreadCount} unread</span>
            ) : (
              'All caught up'
            )}
            {totalCount > 0 && ` · ${totalCount} total`}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => loadNotifications()}
            className="btn-ghost flex items-center gap-1.5 text-sm"
          >
            <MdRefresh /> Refresh
          </button>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="btn-ghost flex items-center gap-1.5 text-sm text-primary-600"
            >
              <MdDoneAll /> Mark all read
            </button>
          )}
          <button
            onClick={handleDeleteAllRead}
            disabled={deleting}
            className="btn-ghost flex items-center gap-1.5 text-sm text-red-500 hover:text-red-600"
          >
            <MdDeleteSweep /> {deleting ? 'Deleting…' : 'Delete read'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
          <input
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
            placeholder="Search notifications…"
            className="input-field pl-10"
          />
        </div>

        {/* Read filter */}
        <select
          value={filterRead}
          onChange={e => { setFilterRead(e.target.value); setPage(1) }}
          className="input-field sm:w-36"
        >
          <option value="">All</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
        </select>

        {/* Date from */}
        <input
          type="date"
          value={dateFrom}
          onChange={e => { setDateFrom(e.target.value); setPage(1) }}
          className="input-field sm:w-40"
        />

        {/* Date to */}
        <input
          type="date"
          value={dateTo}
          onChange={e => { setDateTo(e.target.value); setPage(1) }}
          className="input-field sm:w-40"
        />
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 bg-slate-100 dark:bg-dark-700 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-20 text-center"
        >
          <MdInbox className="text-6xl text-slate-300 dark:text-dark-600 mb-4" />
          <h3 className="text-lg font-semibold text-slate-500 dark:text-dark-400">No notifications found</h3>
          <p className="text-sm text-slate-400 mt-1">
            {search || filterRead || dateFrom || dateTo ? 'Try adjusting your filters.' : "You're all caught up!"}
          </p>
        </motion.div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {notifications.map((n, i) => (
              <motion.div
                key={n.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ delay: i * 0.02 }}
                onClick={() => handleMarkRead(n)}
                className={`
                  relative flex items-start gap-4 p-4 rounded-2xl border cursor-pointer
                  transition-all duration-150 group
                  ${!n.is_read
                    ? `${TYPE_BG[n.notification_type] || 'bg-primary-50/60 dark:bg-primary-900/10 border-primary-100 dark:border-primary-800/30'} shadow-sm`
                    : 'bg-white dark:bg-dark-800 border-slate-100 dark:border-dark-700 opacity-70 hover:opacity-100'
                  }
                `}
              >
                {/* Unread dot */}
                {!n.is_read && (
                  <span className="absolute top-4 left-4 w-2 h-2 rounded-full bg-primary-500 ring-2 ring-white dark:ring-dark-800" />
                )}

                {/* Icon */}
                <div className={`mt-0.5 text-xl flex-shrink-0 pl-3 ${TYPE_COLOR[n.notification_type] || 'text-slate-400'}`}>
                  <MdCheckCircle />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-sm font-semibold leading-tight ${!n.is_read ? 'text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'}`}>
                      {n.title}
                    </p>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {n.link && (
                        <MdOpenInNew className="text-slate-400 group-hover:text-primary-500 text-sm transition-colors" title="Go to related page" />
                      )}
                      <button
                        onClick={(e) => handleDelete(n, e)}
                        className="p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                        title="Delete notification"
                      >
                        <MdDelete className="text-sm" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{n.message}</p>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-3 text-xs text-slate-400">
                      <span>{formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}</span>
                      <span>·</span>
                      <span>{format(new Date(n.created_at), 'MMM d, yyyy · HH:mm')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-medium ${TYPE_COLOR[n.notification_type] || 'text-slate-400'}`}>
                        {n.notification_type}
                      </span>
                      {n.sender_name && (
                        <span className="text-xs text-slate-400">from {n.sender_name}</span>
                      )}
                      {n.is_read && n.read_at && (
                        <span className="text-xs text-slate-300 dark:text-dark-600">
                          Read {formatDistanceToNow(new Date(n.read_at), { addSuffix: true })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4">
          <p className="text-sm text-slate-500">
            Page {page} of {totalPages} · {totalCount} notifications
          </p>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
              className="btn-secondary text-sm disabled:opacity-40"
            >
              Previous
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(p => p + 1)}
              className="btn-secondary text-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
