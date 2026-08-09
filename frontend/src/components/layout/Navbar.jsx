import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MdMenu, MdNotifications, MdDarkMode, MdLightMode, MdChevronLeft,
  MdOpenInNew, MdDoneAll, MdCheckCircle, MdPerson, MdSettings,
  MdLock, MdLogout, MdKeyboardArrowDown,
} from 'react-icons/md'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { notificationService } from '../../services'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

const TYPE_COLOR = {
  success: 'text-emerald-500',
  error:   'text-red-500',
  warning: 'text-amber-500',
  info:    'text-blue-500',
}
const TYPE_TOAST = {
  success: (t) => toast.success(t),
  error:   (t) => toast.error(t),
  warning: (t) => toast(t, { icon: '⚠️' }),
  info:    (t) => toast(t, { icon: 'ℹ️' }),
}

const ROLE_LABEL = {
  admin:            'Administrator',
  hod:              'Head of Department',
  pt_coordinator:   'PT Coordinator',
  fyp_coordinator:  'FYP Coordinator',
  academic_officer: 'Academic Officer',
}

const ROLE_AVATAR_COLOR = {
  admin:            'from-primary-500 to-secondary-500',
  hod:              'from-violet-500 to-purple-600',
  pt_coordinator:   'from-emerald-500 to-teal-600',
  fyp_coordinator:  'from-teal-500 to-cyan-600',
  academic_officer: 'from-sky-500 to-blue-600',
}

export default function Navbar({ onMenuClick, onCollapseClick, sidebarCollapsed }) {
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const navigate = useNavigate()

  const [showNotifs,     setShowNotifs]     = useState(false)
  const [showProfile,    setShowProfile]    = useState(false)
  const [notifications,  setNotifications]  = useState([])
  const [unreadCount,    setUnreadCount]    = useState(0)

  const seenIds     = useRef(new Set())
  const initialized = useRef(false)
  const profileRef  = useRef(null)
  const notifRef    = useRef(null)

  // ── Close dropdowns on outside click ─────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setShowProfile(false)
      if (notifRef.current  && !notifRef.current.contains(e.target))    setShowNotifs(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // ── Notification polling ──────────────────────────────────────────────────
  const fetchNotifications = useCallback(async () => {
    try {
      const [nRes, cRes] = await Promise.all([
        notificationService.getAll({ page_size: 15 }),
        notificationService.unreadCount(),
      ])
      const items = nRes.data.results || nRes.data
      if (initialized.current) {
        items
          .filter(n => !n.is_read && !seenIds.current.has(n.id))
          .slice(0, 3)
          .forEach(n => { const fn = TYPE_TOAST[n.notification_type] || toast; fn(n.title) })
      }
      items.forEach(n => seenIds.current.add(n.id))
      initialized.current = true
      setNotifications(items)
      setUnreadCount(cRes.data.unread_count)
    } catch {}
  }, [])

  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(fetchNotifications, 8000)
    const onVisible = () => { if (document.visibilityState === 'visible') fetchNotifications() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', onVisible) }
  }, [fetchNotifications])

  // ── Notification handlers ─────────────────────────────────────────────────
  const handleNotifClick = async (n) => {
    setShowNotifs(false)
    if (!n.is_read) {
      try {
        await notificationService.markRead(n.id)
        setNotifications(prev => prev.map(x => x.id === n.id ? { ...x, is_read: true } : x))
        setUnreadCount(c => Math.max(0, c - 1))
      } catch {}
    }
    if (n.link) navigate(n.link)
  }

  const markAllRead = async () => {
    await notificationService.markAllRead()
    setUnreadCount(0)
    setNotifications(prev => prev.map(x => ({ ...x, is_read: true })))
  }

  // ── Profile handlers ──────────────────────────────────────────────────────
  const handleLogout = async () => {
    setShowProfile(false)
    await logout()
    navigate('/login')
  }

  const handleNav = (path) => { setShowProfile(false); navigate(path) }

  const avatarGradient = ROLE_AVATAR_COLOR[user?.role] || 'from-primary-500 to-secondary-500'
  const roleLabel      = ROLE_LABEL[user?.role] || user?.role

  return (
    <header className="h-16 bg-white dark:bg-dark-800 border-b border-slate-100 dark:border-dark-700 px-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">

      {/* ── Left: hamburger + logo ───────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <button onClick={onMenuClick} className="lg:hidden p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-dark-700 transition-colors">
          <MdMenu className="text-xl text-slate-600 dark:text-slate-300" />
        </button>
        <button onClick={onCollapseClick} className="hidden lg:flex p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-dark-700 transition-colors items-center justify-center">
          <MdChevronLeft className={`text-xl text-slate-600 dark:text-slate-300 transition-transform duration-300 ${sidebarCollapsed ? 'rotate-180' : ''}`} />
        </button>
        <div className="hidden md:flex items-center gap-2 lg:gap-3">
          <img src="/images/suza_logo.jpeg" alt="SUZA Logo" className="w-8 h-8 rounded" />
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">State University of Zanzibar</p>
            <p className="text-xs text-primary-600 dark:text-primary-400 leading-tight font-medium">Budget Tracking &amp; Management</p>
          </div>
        </div>
        <div className="md:hidden">
          <img src="/images/suza_logo.jpeg" alt="SUZA" className="w-6 h-6 rounded" />
        </div>
      </div>

      {/* ── Right: actions ───────────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5">

        {/* Theme toggle */}
        <button onClick={toggle} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-dark-700 transition-colors" title="Toggle theme">
          {dark
            ? <MdLightMode className="text-xl text-amber-400" />
            : <MdDarkMode  className="text-xl text-slate-500" />
          }
        </button>

        {/* ── Notification Bell ─────────────────────────────────────── */}
        <div className="relative" ref={notifRef}>
          <button
            id="notif-bell-btn"
            onClick={() => { setShowNotifs(s => !s); setShowProfile(false) }}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-dark-700 transition-colors relative"
            title="Notifications"
          >
            <MdNotifications className="text-xl text-slate-500 dark:text-slate-300" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {showNotifs && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ duration: 0.15, ease: 'easeOut' }}
                className="absolute right-0 top-12 w-80 bg-white dark:bg-dark-800 rounded-2xl shadow-2xl border border-slate-100 dark:border-dark-700 z-50 overflow-hidden"
              >
                {/* Header */}
                <div className="px-4 py-3 border-b border-slate-100 dark:border-dark-700 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-800 dark:text-white text-sm">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 bg-red-100 text-red-600 text-xs font-bold rounded-full">{unreadCount}</span>
                    )}
                  </div>
                  <button onClick={markAllRead} className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1">
                    <MdDoneAll className="text-sm" /> Mark all read
                  </button>
                </div>

                {/* List */}
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-50 dark:divide-dark-700">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-sm">No notifications</div>
                  ) : (
                    notifications.slice(0, 8).map(n => (
                      <button key={n.id} onClick={() => handleNotifClick(n)}
                        className={`w-full text-left p-3 hover:bg-slate-50 dark:hover:bg-dark-700 transition-colors ${!n.is_read ? 'bg-primary-50/60 dark:bg-primary-900/10' : ''}`}
                      >
                        <div className="flex items-start gap-2">
                          <MdCheckCircle className={`mt-0.5 text-sm flex-shrink-0 ${TYPE_COLOR[n.notification_type] || 'text-slate-400'}`} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <p className={`text-xs font-semibold truncate ${!n.is_read ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>{n.title}</p>
                              {!n.is_read && <span className="w-2 h-2 rounded-full bg-primary-500 flex-shrink-0" />}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed line-clamp-2">{n.message}</p>
                            <p className="text-[10px] text-slate-400 mt-1">{formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}</p>
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>

                {/* Footer */}
                <div className="px-4 py-2.5 border-t border-slate-100 dark:border-dark-700">
                  <Link to="/notifications" onClick={() => setShowNotifs(false)}
                    className="flex items-center justify-center gap-1.5 text-xs text-primary-600 hover:text-primary-700 font-medium py-1">
                    <MdOpenInNew className="text-sm" /> View all notifications
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Profile Dropdown ──────────────────────────────────────── */}
        <div className="relative ml-1" ref={profileRef}>
          <button
            id="profile-menu-btn"
            onClick={() => { setShowProfile(s => !s); setShowNotifs(false) }}
            className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-dark-700 transition-colors group"
          >
            {/* Avatar */}
            <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${avatarGradient} flex items-center justify-center text-white font-bold text-xs flex-shrink-0 shadow-sm`}>
              {user?.profile_image
                ? <img src={user.profile_image} alt="Avatar" className="w-full h-full rounded-full object-cover" />
                : <>{user?.first_name?.[0]}{user?.last_name?.[0]}</>
              }
            </div>
            {/* Name + Role */}
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-slate-800 dark:text-white leading-tight">{user?.first_name} {user?.last_name}</p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-tight">{roleLabel}</p>
            </div>
            <MdKeyboardArrowDown className={`text-slate-400 text-lg transition-transform duration-200 ${showProfile ? 'rotate-180' : ''}`} />
          </button>

          {/* Dropdown */}
          <AnimatePresence>
            {showProfile && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ duration: 0.15, ease: 'easeOut' }}
                className="absolute right-0 top-12 w-64 bg-white dark:bg-dark-800 rounded-2xl shadow-2xl border border-slate-100 dark:border-dark-700 z-50 overflow-hidden"
              >
                {/* User card */}
                <div className="px-4 py-4 border-b border-slate-100 dark:border-dark-700">
                  <div className="flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${avatarGradient} flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow`}>
                      {user?.profile_image
                        ? <img src={user.profile_image} alt="Avatar" className="w-full h-full rounded-full object-cover" />
                        : <>{user?.first_name?.[0]}{user?.last_name?.[0]}</>
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{user?.first_name} {user?.last_name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user?.email}</p>
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
                        {roleLabel}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Menu items */}
                <div className="py-1.5">
                  <ProfileMenuItem icon={MdPerson} label="My Profile" onClick={() => handleNav('/settings/profile')} />
                  <ProfileMenuItem icon={MdLock} label="Change Password" onClick={() => handleNav('/settings/change-password')} />
                </div>

                {/* Sign out */}
                <div className="py-1.5 border-t border-slate-100 dark:border-dark-700">
                  <ProfileMenuItem
                    icon={MdLogout}
                    label="Sign Out"
                    onClick={handleLogout}
                    danger
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}

function ProfileMenuItem({ icon: Icon, label, onClick, danger = false }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors
        ${danger
          ? 'text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600'
          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-dark-700 hover:text-primary-600 dark:hover:text-primary-400'
        }`}
    >
      <Icon className="text-base flex-shrink-0" />
      {label}
    </button>
  )
}
