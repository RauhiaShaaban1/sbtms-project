import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'

// Auth pages
import Login from './pages/auth/Login'
import ChangePassword from './pages/auth/ChangePassword'
import ForgotPassword from './pages/auth/ForgotPassword'

// Layout
import DashboardLayout from './components/layout/DashboardLayout'

// Dashboard pages
import AdminDashboard from './pages/dashboard/AdminDashboard'
import HODDashboard from './pages/dashboard/HODDashboard'
import UserDashboard from './pages/dashboard/UserDashboard'

// Activity pages
import ActivityList from './pages/activities/ActivityList'
import ActivityForm from './pages/activities/ActivityForm'
import ActivityDetail from './pages/activities/ActivityDetail'

// Fund Request pages (legacy)
import RequestHistory from './pages/requests/RequestHistory'
import PendingRequests from './pages/requests/PendingRequests'

// Expense pages
import ExpenseList from './pages/expenses/ExpenseList'

// Report pages
import ReportsDashboard from './pages/reports/ReportsDashboard'

// Settings pages
import Profile from './pages/settings/Profile'
import UserManagement from './pages/settings/UserManagement'
import ChangePasswordPage from './pages/settings/ChangePasswordPage'

// Notifications page
import NotificationsPage from './pages/notifications/NotificationsPage'

// ── Workflow pages ──────────────────────────────────────────────────────────
import SubmitRequest from './pages/workflow/SubmitRequest'
import MyRequests from './pages/workflow/MyRequests'
import RequestDetail from './pages/workflow/RequestDetail'
import EditRequest from './pages/workflow/EditRequest'
import HODReviewQueue from './pages/workflow/HODReviewQueue'
import HODReviewHistory from './pages/workflow/HODReviewHistory'
import HODReviewDetail from './pages/workflow/HODReviewDetail'
import AdminReviewQueue from './pages/workflow/AdminReviewQueue'
import AdminReviewDetail from './pages/workflow/AdminReviewDetail'
import AdminERMAXQueue from './pages/workflow/AdminERMAXQueue'
import AdminERMAXDetail from './pages/workflow/AdminERMAXDetail'
import AdminPaymentQueue from './pages/workflow/AdminPaymentQueue'
import AllRequests from './pages/workflow/AllRequests'

const APPLICANT_ROLES = ['pt_coordinator', 'fyp_coordinator', 'academic_officer']

const PrivateRoute = ({ children, roles }) => {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div></div>
  if (!user) return <Navigate to="/login" replace />
  if (user?.force_password_change) return <Navigate to="/change-password" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />
  return children
}

const DashboardRedirect = () => {
  const { user } = useAuth()
  if (user?.role === 'admin') return <Navigate to="/dashboard/admin" replace />
  if (user?.role === 'hod')   return <Navigate to="/dashboard/hod" replace />
  return <Navigate to="/dashboard/user" replace />
}

export default function App() {
  const { user } = useAuth()
  return (
    <Routes>
      {/* Public */}
      <Route path="/login"           element={!user ? <Login />          : <Navigate to="/dashboard" />} />
      <Route path="/change-password" element={user  ? <ChangePassword /> : <Navigate to="/login" />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* Protected */}
      <Route path="/" element={<PrivateRoute><DashboardLayout /></PrivateRoute>}>
        <Route index element={<DashboardRedirect />} />
        <Route path="dashboard" element={<DashboardRedirect />} />

        {/* Role-based dashboards */}
        <Route path="dashboard/admin" element={<PrivateRoute roles={['admin']}><AdminDashboard /></PrivateRoute>} />
        <Route path="dashboard/hod"   element={<PrivateRoute roles={['hod']}><HODDashboard /></PrivateRoute>} />
        <Route path="dashboard/user"  element={<PrivateRoute roles={[...APPLICANT_ROLES, 'admin', 'hod']}><UserDashboard /></PrivateRoute>} />

        {/* Activities (Admin view) */}
        <Route path="activities"          element={<ActivityList />} />
        <Route path="activities/new"      element={<ActivityForm />} />
        <Route path="activities/:id"      element={<ActivityDetail />} />
        <Route path="activities/:id/edit" element={<ActivityForm />} />

        {/* Legacy Fund Requests */}
        <Route path="requests/history" element={<RequestHistory />} />
        <Route path="requests/pending" element={<PrivateRoute roles={['admin']}><PendingRequests /></PrivateRoute>} />

        {/* Expenses */}
        <Route path="expenses" element={<ExpenseList />} />

        {/* Reports */}
        <Route path="reports" element={<PrivateRoute roles={['admin']}><ReportsDashboard /></PrivateRoute>} />

        {/* Settings */}
        <Route path="settings/profile"         element={<Profile />} />
        <Route path="settings/change-password" element={<ChangePasswordPage />} />
        <Route path="settings/users"           element={<PrivateRoute roles={['admin']}><UserManagement /></PrivateRoute>} />

        {/* Notifications */}
        <Route path="notifications" element={<NotificationsPage />} />

        {/* ── Workflow — Applicant Routes ─────────────────────────── */}
        <Route path="workflow/submit"              element={<PrivateRoute roles={APPLICANT_ROLES}><SubmitRequest /></PrivateRoute>} />
        <Route path="workflow/my-requests"         element={<PrivateRoute roles={APPLICANT_ROLES}><MyRequests /></PrivateRoute>} />
        <Route path="workflow/requests/:id"        element={<RequestDetail />} />
        <Route path="workflow/requests/:id/edit"   element={<PrivateRoute roles={APPLICANT_ROLES}><EditRequest /></PrivateRoute>} />

        {/* ── Workflow — HOD Routes ───────────────────────────────── */}
        <Route path="workflow/hod/queue"           element={<PrivateRoute roles={['hod', 'admin']}><HODReviewQueue /></PrivateRoute>} />
        <Route path="workflow/hod/history"         element={<PrivateRoute roles={['hod', 'admin']}><HODReviewHistory /></PrivateRoute>} />
        <Route path="workflow/hod/review/:id"      element={<PrivateRoute roles={['hod', 'admin']}><HODReviewDetail /></PrivateRoute>} />

        {/* ── Workflow — Admin Routes ─────────────────────────────── */}
        <Route path="workflow/admin/queue"         element={<PrivateRoute roles={['admin']}><AdminReviewQueue /></PrivateRoute>} />
        <Route path="workflow/admin/review/:id"    element={<PrivateRoute roles={['admin']}><AdminReviewDetail /></PrivateRoute>} />
        <Route path="workflow/admin/ermax-queue"   element={<PrivateRoute roles={['admin']}><AdminERMAXQueue /></PrivateRoute>} />
        <Route path="workflow/admin/ermax/:id"     element={<PrivateRoute roles={['admin']}><AdminERMAXDetail /></PrivateRoute>} />
        <Route path="workflow/admin/payments"      element={<PrivateRoute roles={['admin']}><AdminPaymentQueue /></PrivateRoute>} />
        <Route path="workflow/all-requests"        element={<PrivateRoute roles={['admin']}><AllRequests /></PrivateRoute>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
