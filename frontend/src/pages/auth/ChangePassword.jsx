import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { MdLock, MdVisibility, MdVisibilityOff, MdCheckCircle } from 'react-icons/md'
import { useAuth } from '../../context/AuthContext'
import api from '../../services/api'
import toast from 'react-hot-toast'

export default function ChangePassword() {
  const { user, updateUser } = useAuth()
  const navigate = useNavigate()
  const [showOldPwd, setShowOldPwd] = useState(false)
  const [showNewPwd, setShowNewPwd] = useState(false)
  const [showConfirmPwd, setShowConfirmPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, watch, formState: { errors } } = useForm()
  const newPwd = watch('new_password')
  const passwordRules = {
    required: 'New password is required',
    minLength: { value: 8, message: 'Password must be at least 8 characters' },
    pattern: {
      value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/,
      message: 'Use uppercase, lowercase, number, and special character.',
    },
  }

  const onSubmit = async (data) => {
    if (data.new_password !== data.confirm_password) {
      toast.error('New passwords do not match')
      return
    }

    setLoading(true)
    try {
      const res = await api.post('/auth/change-password/', {
        old_password: data.old_password,
        new_password: data.new_password,
        new_password2: data.confirm_password,
      })

      // ── Save new tokens and updated user data ──
      if (res.data?.access) {
        localStorage.setItem('access_token',  res.data.access)
        localStorage.setItem('refresh_token', res.data.refresh)
        api.defaults.headers.common['Authorization'] = `Bearer ${res.data.access}`
      }
      if (res.data?.user) updateUser(res.data.user)

      toast.success('Password changed successfully! Redirecting to dashboard...')

      // Redirect to the appropriate dashboard based on the user's role
      setTimeout(() => {
        const updatedUser = res.data?.user || user
        if (updatedUser?.role === 'admin') navigate('/dashboard/admin')
        else if (updatedUser?.role === 'finance') navigate('/dashboard/finance')
        else navigate('/dashboard/user')
      }, 1000)
    } catch (err) {
      // Handle backend errors (old_password may be an array or a string)
      const d = err.response?.data
      const msg = d?.old_password?.[0]
            || d?.old_password
            || d?.detail
            || d?.non_field_errors?.[0]
            || 'Failed to change password'
      toast.error(String(msg))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-800 to-secondary-900 flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-primary-500/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-secondary-500/20 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }} animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            className="w-20 h-20 bg-white/10 backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/20 shadow-2xl"
          >
            <MdCheckCircle className="text-4xl text-emerald-400" />
          </motion.div>
          <h1 className="text-2xl font-bold text-white">Set New Password</h1>
          <p className="text-primary-200 text-sm mt-2">This is your first login. Please set a new password to secure your account.</p>
        </div>

        {/* Form card */}
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Old Password */}
            <div>
              <label className="block text-sm font-medium text-primary-200 mb-1.5">Current Password (Temporary)</label>
              <div className="relative">
                <MdLock className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-300 text-lg" />
                <input
                  {...register('old_password', { required: 'Current password is required' })}
                  type={showOldPwd ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-primary-300/60 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/40 transition-all"
                />
                <button type="button" onClick={() => setShowOldPwd(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-primary-300 hover:text-white transition-colors">
                  {showOldPwd ? <MdVisibilityOff className="text-lg" /> : <MdVisibility className="text-lg" />}
                </button>
              </div>
              {errors.old_password && <p className="text-red-300 text-xs mt-1">{errors.old_password.message}</p>}
            </div>

            {/* New Password */}
            <div>
              <label className="block text-sm font-medium text-primary-200 mb-1.5">New Password</label>
              <div className="relative">
                <MdLock className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-300 text-lg" />
                <input
                  {...register('new_password', passwordRules)}
                  type={showNewPwd ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-primary-300/60 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/40 transition-all"
                />
                <button type="button" onClick={() => setShowNewPwd(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-primary-300 hover:text-white transition-colors">
                  {showNewPwd ? <MdVisibilityOff className="text-lg" /> : <MdVisibility className="text-lg" />}
                </button>
              </div>
              {errors.new_password && <p className="text-red-300 text-xs mt-1">{errors.new_password.message}</p>}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-primary-200 mb-1.5">Confirm Password</label>
              <div className="relative">
                <MdLock className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-300 text-lg" />
                <input
                  {...register('confirm_password', { required: 'Please confirm your password' })}
                  type={showConfirmPwd ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-primary-300/60 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/40 transition-all"
                />
                <button type="button" onClick={() => setShowConfirmPwd(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-primary-300 hover:text-white transition-colors">
                  {showConfirmPwd ? <MdVisibilityOff className="text-lg" /> : <MdVisibility className="text-lg" />}
                </button>
              </div>
              {errors.confirm_password && <p className="text-red-300 text-xs mt-1">{errors.confirm_password.message}</p>}
              {newPwd && watch('confirm_password') && newPwd !== watch('confirm_password') && (
                <p className="text-red-300 text-xs mt-1">Passwords do not match</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-3 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
            >
              {loading ? 'Setting Password...' : 'Set New Password'}
            </button>
          </form>

          <div className="mt-6 p-4 bg-white/5 rounded-xl border border-white/10">
            <p className="text-xs text-primary-300 text-center">
              Password must be at least 8 characters long and include uppercase, lowercase, numbers, and special characters for security.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
