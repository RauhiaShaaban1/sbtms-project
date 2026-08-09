import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { MdLock, MdVisibility, MdVisibilityOff, MdSave, MdArrowBack } from 'react-icons/md'
import { useAuth } from '../../context/AuthContext'
import { userService } from '../../services'
import toast from 'react-hot-toast'

export default function ChangePasswordPage() {
  const { user, updateUser } = useAuth()
  const navigate = useNavigate()
  const [showOldPwd, setShowOldPwd]         = useState(false)
  const [showNewPwd, setShowNewPwd]         = useState(false)
  const [showConfirmPwd, setShowConfirmPwd] = useState(false)
  const [loading, setLoading]               = useState(false)

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm()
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
      const res = await userService.changePassword({
        old_password:  data.old_password,
        new_password:  data.new_password,
        new_password2: data.confirm_password,
      })

      if (res.data?.user) updateUser(res.data.user)
      toast.success('Password updated successfully!')
      reset()
    } catch (err) {
      const d = err.response?.data
      const msg = d?.old_password?.[0]
            || d?.old_password
            || d?.detail
            || d?.non_field_errors?.[0]
            || (typeof d === 'object' ? Object.values(d).flat().join(' ') : 'Failed to update password')
      toast.error(String(msg))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      {/* Header & Breadcrumb */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
            <Link to="/dashboard" className="hover:text-primary-600">Home</Link>
            <span>/</span>
            <Link to="/settings/profile" className="hover:text-primary-600">Profile</Link>
            <span>/</span>
            <span className="text-slate-600 dark:text-slate-300 font-medium">Change Password</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Change Password</h1>
          <p className="text-sm text-slate-500 mt-0.5">Ensure your account is using a strong and secure password</p>
        </div>
        <button onClick={() => navigate(-1)} className="btn-ghost text-sm flex items-center gap-1">
          <MdArrowBack /> Back
        </button>
      </div>

      {/* Card */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card">
        <h3 className="font-semibold text-slate-800 dark:text-white mb-6 flex items-center gap-2 border-b border-slate-100 dark:border-dark-700 pb-3">
          <MdLock className="text-primary-500 text-xl" /> Update Security Credentials
        </h3>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Current Password */}
          <div>
            <label className="label">Current Password</label>
            <div className="relative">
              <input
                {...register('old_password', { required: 'Current password is required' })}
                type={showOldPwd ? 'text' : 'password'}
                placeholder="Enter your current password"
                className="input-field pr-10"
              />
              <button
                type="button"
                onClick={() => setShowOldPwd(s => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                {showOldPwd ? <MdVisibilityOff className="text-lg" /> : <MdVisibility className="text-lg" />}
              </button>
            </div>
            {errors.old_password && <p className="text-red-500 text-xs mt-1">{errors.old_password.message}</p>}
          </div>

          {/* New Password & Confirm Password Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">New Password</label>
              <div className="relative">
                <input
                  {...register('new_password', passwordRules)}
                  type={showNewPwd ? 'text' : 'password'}
                  placeholder="At least 8 characters"
                  className="input-field pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPwd(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                >
                  {showNewPwd ? <MdVisibilityOff className="text-lg" /> : <MdVisibility className="text-lg" />}
                </button>
              </div>
              {errors.new_password && <p className="text-red-500 text-xs mt-1">{errors.new_password.message}</p>}
            </div>

            <div>
              <label className="label">Confirm New Password</label>
              <div className="relative">
                <input
                  {...register('confirm_password', { required: 'Please confirm your new password' })}
                  type={showConfirmPwd ? 'text' : 'password'}
                  placeholder="Repeat new password"
                  className="input-field pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPwd(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                >
                  {showConfirmPwd ? <MdVisibilityOff className="text-lg" /> : <MdVisibility className="text-lg" />}
                </button>
              </div>
              {errors.confirm_password && <p className="text-red-500 text-xs mt-1">{errors.confirm_password.message}</p>}
              {newPwd && watch('confirm_password') && newPwd !== watch('confirm_password') && (
                <p className="text-red-500 text-xs mt-1">Passwords do not match</p>
              )}
            </div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-dark-750 rounded-xl border border-slate-200 dark:border-dark-600 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            💡 Password must be at least 8 characters and include uppercase, lowercase, numbers, and special characters.
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary text-sm">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary text-sm flex items-center gap-2">
              <MdSave /> {loading ? 'Updating Password…' : 'Update Password'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  )
}
