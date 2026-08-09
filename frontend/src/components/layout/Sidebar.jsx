import { NavLink } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import {
  MdDashboard, MdEventNote, MdRequestPage, MdAttachMoney,
  MdBarChart, MdPeople, MdRateReview, MdCloudUpload,
  MdPayment, MdFactCheck, MdHistory, MdAddCircle,
} from 'react-icons/md'

// ── Sectioned Navigation Configs ──────────────────────────────────────────

const adminSections = [
  {
    section: null, // Top standalone
    items: [
      { label: 'Dashboard', icon: MdDashboard, path: '/dashboard/admin' },
    ],
  },
  {
    section: 'REQUEST MANAGEMENT',
    items: [
      { label: 'Review Requests',   icon: MdFactCheck,   path: '/workflow/admin/queue' },
      { label: 'HOD Review Queue',  icon: MdRateReview,  path: '/workflow/hod/queue' },
      { label: 'ERMAX Submissions', icon: MdCloudUpload, path: '/workflow/admin/ermax-queue' },
      { label: 'Payment Requests',  icon: MdPayment,     path: '/workflow/admin/payments' },
      { label: 'All Requests',      icon: MdHistory,     path: '/workflow/all-requests' },
    ],
  },
  {
    section: 'FINANCIAL MANAGEMENT',
    items: [
      { label: 'Expenses', icon: MdAttachMoney, path: '/expenses' },
      { label: 'Reports',  icon: MdBarChart,    path: '/reports' },
    ],
  },
  {
    section: 'SYSTEM MANAGEMENT',
    items: [
      { label: 'User Management', icon: MdPeople,    path: '/settings/users' },
      { label: 'Activities',      icon: MdEventNote, path: '/activities' },
    ],
  },
]

const hodSections = [
  {
    section: null,
    items: [
      { label: 'Dashboard', icon: MdDashboard, path: '/dashboard/hod' },
    ],
  },
  {
    section: 'REQUEST MANAGEMENT',
    items: [
      { label: 'Review Queue',   icon: MdRateReview, path: '/workflow/hod/queue' },
      { label: 'Review History', icon: MdHistory,    path: '/workflow/hod/history' },
    ],
  },
]

const applicantSections = [
  {
    section: null,
    items: [
      { label: 'Dashboard', icon: MdDashboard, path: '/dashboard/user' },
    ],
  },
  {
    section: 'REQUEST MANAGEMENT',
    items: [
      { label: 'New Budget Request', icon: MdAddCircle,   path: '/workflow/submit' },
      { label: 'My Requests',        icon: MdRequestPage, path: '/workflow/my-requests' },
    ],
  },
]

const ROLE_SECTIONS = {
  admin:            adminSections,
  hod:              hodSections,
  pt_coordinator:   applicantSections,
  fyp_coordinator:  applicantSections,
  academic_officer: applicantSections,
}

const ROLE_LABEL = {
  admin:            'Administrator',
  hod:              'Head of Department',
  pt_coordinator:   'PT Coordinator',
  fyp_coordinator:  'FYP Coordinator',
  academic_officer: 'Academic Officer',
}

const ROLE_AVATAR_GRADIENT = {
  admin:            'from-primary-500 to-secondary-500',
  hod:              'from-violet-500 to-purple-600',
  pt_coordinator:   'from-emerald-500 to-teal-600',
  fyp_coordinator:  'from-teal-500 to-cyan-600',
  academic_officer: 'from-sky-500 to-blue-600',
}

export default function Sidebar({ open, onClose, collapsed }) {
  const { user } = useAuth()
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024)

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const navSections        = ROLE_SECTIONS[user?.role] || applicantSections
  const roleLabel          = ROLE_LABEL[user?.role]    || user?.role
  const avatarGradient     = ROLE_AVATAR_GRADIENT[user?.role] || 'from-primary-500 to-secondary-500'
  const effectiveCollapsed = isMobile ? false : (collapsed || false)

  return (
    <>
      {/* Mobile Backdrop */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-20 lg:hidden"
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      {/* Sidebar Container */}
      <motion.aside
        initial={false}
        animate={{
          x:     isMobile ? (open ? 0 : '-100%') : 0,
          width: effectiveCollapsed ? 80 : 260,
        }}
        transition={{ type: 'spring', damping: 26, stiffness: 220 }}
        className="fixed left-0 top-0 h-full bg-white dark:bg-dark-800 border-r border-slate-100 dark:border-dark-700 z-30 flex flex-col shadow-xl lg:translate-x-0 lg:static lg:shadow-none overflow-hidden select-none"
      >
        {/* Header / Logo */}
        <div className="p-4 border-b border-slate-100 dark:border-dark-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white shadow-sm border border-slate-100 p-1 flex-shrink-0">
              <img src="/images/suza_logo.jpeg" alt="SUZA" className="w-full h-full object-contain rounded" />
            </div>
            <motion.div
              initial={false}
              animate={{ opacity: effectiveCollapsed ? 0 : 1, width: effectiveCollapsed ? 0 : 'auto' }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden whitespace-nowrap"
            >
              <p className="font-bold text-slate-900 dark:text-white text-sm leading-tight">SUZA SBTMS</p>
              <p className="text-[10px] text-slate-400 font-medium leading-tight">Budget &amp; Tracking System</p>
            </motion.div>
          </div>
        </div>

        {/* Administrator / User Profile Card (Fixed at Top of Sidebar) */}
        <div className="p-3 border-b border-slate-100 dark:border-dark-700">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-dark-750 border border-slate-100 dark:border-dark-700 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${avatarGradient} flex items-center justify-center text-white font-bold text-xs flex-shrink-0 shadow-sm`}>
              {user?.profile_image
                ? <img src={user.profile_image} alt="Avatar" className="w-full h-full rounded-full object-cover" />
                : <>{user?.first_name?.[0]}{user?.last_name?.[0]}</>
              }
            </div>
            <motion.div
              initial={false}
              animate={{ opacity: effectiveCollapsed ? 0 : 1, width: effectiveCollapsed ? 0 : 'auto' }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden whitespace-nowrap min-w-0"
            >
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{user?.first_name} {user?.last_name}</p>
              <p className="text-[10px] text-primary-600 dark:text-primary-400 font-medium truncate">{roleLabel}</p>
            </motion.div>
          </div>
        </div>

        {/* Grouped Navigation Links */}
        <nav className="flex-1 px-3 py-3 space-y-4 overflow-y-auto custom-scrollbar">
          {navSections.map((sec, secIdx) => (
            <div key={sec.section || `sec-${secIdx}`} className="space-y-1">
              {/* Section Header */}
              {sec.section && (
                <motion.div
                  initial={false}
                  animate={{ opacity: effectiveCollapsed ? 0 : 1, height: effectiveCollapsed ? 0 : 'auto' }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <p className="px-3 pt-2 pb-1 text-[10px] font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase whitespace-nowrap">
                    {sec.section}
                  </p>
                </motion.div>
              )}

              {/* Section Items */}
              {sec.items.map(item => (
                <div key={item.path} className="group relative">
                  <NavLink
                    to={item.path}
                    onClick={() => { if (isMobile) onClose() }}
                    className={({ isActive }) =>
                      `sidebar-item ${isActive ? 'active' : ''} ${effectiveCollapsed ? 'justify-center px-0' : ''}`
                    }
                    title={effectiveCollapsed ? item.label : ''}
                  >
                    <item.icon className="text-lg flex-shrink-0 transition-transform group-hover:scale-110" />
                    <motion.span
                      initial={false}
                      animate={{ opacity: effectiveCollapsed ? 0 : 1, width: effectiveCollapsed ? 0 : 'auto' }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden whitespace-nowrap"
                    >
                      {item.label}
                    </motion.span>
                  </NavLink>

                  {/* Collapsed Tooltip */}
                  {effectiveCollapsed && (
                    <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-slate-900 text-white text-xs font-medium rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-150 whitespace-nowrap pointer-events-none z-50 shadow-xl">
                      {item.label}
                      <div className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-slate-900" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}
        </nav>

        {/* Footer (Collapsed Mode Indicator) */}
        {effectiveCollapsed && (
          <div className="p-3 border-t border-slate-100 dark:border-dark-700 flex justify-center">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="System Active" />
          </div>
        )}
      </motion.aside>
    </>
  )
}
