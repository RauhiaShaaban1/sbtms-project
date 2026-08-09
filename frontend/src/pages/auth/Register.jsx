import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { MdEmail, MdLock, MdPerson, MdPhone, MdBusiness } from 'react-icons/md'
import api from '../../services/api'
import toast from 'react-hot-toast'
import { validations, blockNonText, getAuthInputCls } from '../../utils/validation'

export default function Register() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, watch, formState: { errors, dirtyFields } } = useForm()
  const pwd = watch('password')

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      await api.post('/auth/register/', data)
      toast.success('Account created! Please log in.')
      navigate('/login')
    } catch (err) {
      const d = err.response?.data
      const msg = typeof d === 'object' ? Object.values(d).flat().join(' ') : 'Registration failed.'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const BASE = "w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-primary-300/60 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/40 transition-all"
  const ic = (field) => getAuthInputCls(BASE, errors[field], dirtyFields[field])

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-800 to-secondary-900 flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-primary-500/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-secondary-500/20 rounded-full blur-3xl" />
      </div>

      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="relative w-full max-w-lg">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-white backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-3 border border-white/20 p-1">
            <img 
              src="/images/suza_logo.jpeg" 
              alt="SUZA Logo" 
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-xl font-bold text-white">Create Account</h1>
          <p className="text-primary-300 text-sm">SUZA Budget Tracking System</p>
        </div>

        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-primary-200 mb-1">First Name</label>
                <div className="relative">
                  <MdPerson className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-300" />
                  <input
                    {...register('first_name', validations.textField('First name'))}
                    onKeyDown={blockNonText}
                    placeholder="First name"
                    className={ic('first_name')}
                  />
                </div>
                {errors.first_name && <p className="text-red-300 text-xs mt-0.5">{errors.first_name.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-primary-200 mb-1">Last Name</label>
                <div className="relative">
                  <MdPerson className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-300" />
                  <input
                    {...register('last_name', validations.textField('Last name'))}
                    onKeyDown={blockNonText}
                    placeholder="Last name"
                    className={ic('last_name')}
                  />
                </div>
                {errors.last_name && <p className="text-red-300 text-xs mt-0.5">{errors.last_name.message}</p>}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-primary-200 mb-1">Email Address</label>
              <div className="relative">
                <MdEmail className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-300" />
                <input
                  {...register('email', validations.suzaEmail)}
                  type="email"
                  placeholder="you@suza.ac.tz"
                  className={ic('email')}
                />
              </div>
              {errors.email && <p className="text-red-300 text-xs mt-0.5">{errors.email.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-primary-200 mb-1">Phone (optional)</label>
                <div className="relative">
                  <MdPhone className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-300" />
                  <input
                    {...register('phone', {
                      pattern: { value: /^[+\d\s\-()]+$/, message: 'Please enter a valid phone number.' },
                    })}
                    placeholder="+255..."
                    className={ic('phone')}
                  />
                </div>
                {errors.phone && <p className="text-red-300 text-xs mt-0.5">{errors.phone.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-primary-200 mb-1">Department</label>
                <div className="relative">
                  <MdBusiness className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-300" />
                  <input {...register('department')} placeholder="Department" className={ic('department')} />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-primary-200 mb-1">Role</label>
              <select {...register('role')}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-white/30 transition-all">
                <option value="user" className="text-slate-900">Committee Member</option>
                <option value="finance" className="text-slate-900">Finance Officer</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-primary-200 mb-1">Password</label>
              <div className="relative">
                <MdLock className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-300" />
                <input
                  {...register('password', { required: 'Password is required.', minLength: { value: 8, message: 'Password must be at least 8 characters.' } })}
                  type="password"
                  placeholder="Min. 8 characters"
                  className={ic('password')}
                />
              </div>
              {errors.password && <p className="text-red-300 text-xs mt-0.5">{errors.password.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-primary-200 mb-1">Confirm Password</label>
              <div className="relative">
                <MdLock className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-300" />
                <input
                  {...register('password2', { required: 'Please confirm your password.', validate: v => v === pwd || 'Passwords do not match.' })}
                  type="password"
                  placeholder="Confirm password"
                  className={ic('password2')}
                />
              </div>
              {errors.password2 && <p className="text-red-300 text-xs mt-0.5">{errors.password2.message}</p>}
            </div>

            <button type="submit" disabled={loading}
              className="w-full py-3 bg-white text-primary-700 font-semibold rounded-xl hover:bg-primary-50 transition-all shadow-lg disabled:opacity-60 active:scale-[0.98]">
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-primary-300 text-sm mt-4">
            Already have an account?{' '}
            <Link to="/login" className="text-white font-medium hover:underline">Sign in</Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
