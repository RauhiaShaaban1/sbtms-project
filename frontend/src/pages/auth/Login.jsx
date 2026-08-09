import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { MdEmail, MdLock, MdVisibility, MdVisibilityOff, MdCheckCircle, MdError } from 'react-icons/md'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

export default function Login() {
  const { login } = useAuth()
  const navigate   = useNavigate()
  const [showPwd, setShowPwd] = useState(false)
  const [loading,  setLoading]  = useState(false)
  const [loginError, setLoginError] = useState(null)
  const { register, handleSubmit, formState: { errors } } = useForm()

  const getErrorMessage = (err) => {
    const status = err.response?.status
    const data = err.response?.data

    // Handle specific error types
    if (status === 401) {
      return 'Invalid email or password. Please check your credentials and try again.'
    }
    if (status === 403) {
      return 'Your account has been deactivated. Please contact an administrator.'
    }
    if (status === 429) {
      return 'Too many login attempts. Please try again later.'
    }
    if (status === 500) {
      return 'Server error. Please try again later.'
    }
    if (status === 0 || !status) {
      return 'Network error. Please check your connection and try again.'
    }

    // Return specific backend error message if available
    if (data?.detail) return data.detail
    if (data?.non_field_errors?.[0]) return data.non_field_errors[0]
    if (typeof data === 'object') {
      const messages = Object.values(data).flat().filter(m => typeof m === 'string')
      if (messages.length > 0) return messages.join(' ')
    }

    return 'Login failed. Please try again.'
  }

  const onSubmit = async (data) => {
    setLoading(true)
    setLoginError(null)
    
    // Show loading toast
    const loadingToast = toast.loading('Signing in...', {
      icon: <div className="w-4 h-4 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
    })

    try {
      const user = await login(data.email, data.password)
      
      toast.dismiss(loadingToast)

      // ── Check if this is the user's first login (temporary password) ──
      if (user.must_change_password || user.force_password_change) {
        toast(
          (t) => (
            <div className="flex items-center gap-2">
              <MdCheckCircle className="text-amber-400 text-lg flex-shrink-0" />
              <div>
                <p className="font-semibold">Welcome, {user.first_name}!</p>
                <p className="text-xs opacity-90">You must change your temporary password before continuing.</p>
              </div>
            </div>
          ),
          { duration: 4000, style: { background: '#78350f', color: '#fef3c7' } }
        )
        setTimeout(() => navigate('/change-password'), 800)
        return
      }

      // ── Regular login ──
      toast.success(
        (t) => (
          <div className="flex items-center gap-2">
            <MdCheckCircle className="text-lg flex-shrink-0" />
            <div>
              <p className="font-semibold">Welcome back, {user.first_name}!</p>
              <p className="text-xs opacity-90">Redirecting you now...</p>
            </div>
          </div>
        ),
        { duration: 3000 }
      )

      // Navigate after a brief delay for user feedback
      setTimeout(() => {
        if (user.role === 'admin') navigate('/dashboard/admin')
        else if (user.role === 'hod') navigate('/dashboard/hod')
        else navigate('/dashboard/user')
      }, 800)
    } catch (err) {
      toast.dismiss(loadingToast)
      const errorMsg = getErrorMessage(err)
      setLoginError(errorMsg)
      
      toast.error(
        (t) => (
          <div className="flex items-start gap-2">
            <MdError className="text-lg flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Login Failed</p>
              <p className="text-xs opacity-90 mt-0.5">{errorMsg}</p>
            </div>
          </div>
        ),
        { duration: 5000 }
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-800 to-secondary-900 flex items-center justify-center p-4">
      {/* Background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-primary-500/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-secondary-500/20 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-white/5 rounded-full blur-2xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md"
      >
        {/* Logo card */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }} animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            className="w-24 h-24 bg-white backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/20 shadow-2xl p-2"
          >
            <img 
              src="/images/suza_logo.jpeg" 
              alt="SUZA Logo" 
              className="w-full h-full object-contain"
            />
          </motion.div>
          <h1 className="text-2xl font-bold text-white">SBTMS</h1>
          <p className="text-primary-200 text-sm mt-1">State University of Zanzibar</p>
          <p className="text-primary-300 text-xs">Budget Tracking & Management System</p>
        </div>

        {/* Form card */}
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl">
          <h2 className="text-xl font-semibold text-white mb-6">Sign in to your account</h2>

          {/* Error Alert */}
          {loginError && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-4 p-3 bg-red-500/20 border border-red-400/50 rounded-lg flex items-start gap-2"
            >
              <MdError className="text-red-400 text-lg flex-shrink-0 mt-0.5" />
              <p className="text-red-200 text-xs">{loginError}</p>
            </motion.div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-primary-200 mb-1.5">Email Address</label>
              <div className="relative">
                <MdEmail className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-300 text-lg" />
                <input
                  {...register('email', { required: 'Email is required', pattern: { value: /\S+@\S+\.\S+/, message: 'Invalid email' } })}
                  type="email"
                  placeholder="you@suza.ac.tz"
                  className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-primary-300/60 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/40 transition-all"
                />
              </div>
              {errors.email && <p className="text-red-300 text-xs mt-1">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-primary-200 mb-1.5">Password</label>
              <div className="relative">
                <MdLock className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-300 text-lg" />
                <input
                  {...register('password', { required: 'Password is required' })}
                  type={showPwd ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-primary-300/60 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/40 transition-all"
                />
                <button type="button" onClick={() => setShowPwd(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-primary-300 hover:text-white transition-colors">
                  {showPwd ? <MdVisibilityOff className="text-lg" /> : <MdVisibility className="text-lg" />}
                </button>
              </div>
              {errors.password && <p className="text-red-300 text-xs mt-1">{errors.password.message}</p>}
            </div>

            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-xs text-primary-300 hover:text-white transition-colors">Forgot password?</Link>
            </div>

            <button
              type="submit" disabled={loading}
              className="w-full py-3 bg-white text-primary-700 font-semibold rounded-xl hover:bg-primary-50 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.98]"
            >
              {loading ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
                  Signing in...
                </div>
              ) : 'Sign In'}
            </button>
          </form>

          {/* Demo credentials */}
          <div className="mt-6 p-3 bg-white/5 rounded-xl border border-white/10">
            <p className="text-xs text-primary-300 font-medium mb-1">Demo Credentials:</p>
            <p className="text-xs text-primary-200">Admin: admin@suza.ac.tz / Admin@1234</p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
