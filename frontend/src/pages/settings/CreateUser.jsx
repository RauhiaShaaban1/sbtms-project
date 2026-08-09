import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useForm } from 'react-hook-form'
import {
  MdAdd, MdEmail, MdPerson, MdPhone, MdBusiness,
  MdContentCopy, MdCheckCircle, MdLock, MdClose, MdShield
} from 'react-icons/md'
import api from '../../services/api'
import toast from 'react-hot-toast'
import { validations, blockNonText, getInputCls } from '../../utils/validation'

export default function CreateUser({ onUserCreated }) {
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(false)

  // Success modal state
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [createdUser, setCreatedUser] = useState(null)
  const [tempPassword, setTempPassword] = useState(null)
  const [copied, setCopied] = useState(false)

  const { register, handleSubmit, reset, formState: { errors, dirtyFields } } = useForm()

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      const response = await api.post('/auth/users/', {
        email: data.email,
        first_name: data.first_name,
        last_name: data.last_name,
        phone: data.phone,
        department: data.department,
        role: data.role,
      })

      // Store user info and temporary password for the success modal
      setCreatedUser({
        name: `${response.data.first_name} ${response.data.last_name}`,
        email: response.data.email,
        role: response.data.role,
      })
      setTempPassword(response.data.temporary_password)
      setCopied(false)

      // Show the success modal
      setShowSuccessModal(true)

      // Reset form and collapse it
      reset()
      setShowForm(false)
      if (onUserCreated) onUserCreated()
    } catch (err) {
      const d = err.response?.data
      const msg = typeof d === 'object' ? Object.values(d).flat().join(' ') : 'Failed to create user'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const copyPassword = async () => {
    if (!tempPassword) return
    try {
      await navigator.clipboard.writeText(tempPassword)
      setCopied(true)
      toast.success('Password copied to clipboard')
      setTimeout(() => setCopied(false), 3000)
    } catch {
      toast.error('Failed to copy — please select and copy manually')
    }
  }

  const closeSuccessModal = () => {
    // Clear the password from memory when the modal is closed
    setShowSuccessModal(false)
    setTempPassword(null)
    setCreatedUser(null)
    setCopied(false)
  }

  const ROLE_LABELS = {
    admin:            'Administrator',
    hod:              'Head of Department',
    pt_coordinator:   'PT Coordinator',
    fyp_coordinator:  'Final Year Project Coordinator',
    academic_officer: 'Academic Officer',
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card mb-6"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Create New User</h3>
          <button
            onClick={() => setShowForm(!showForm)}
            className="btn-primary text-sm"
          >
            <MdAdd /> New User
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">First Name *</label>
                <div className="relative">
                  <MdPerson className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
                  <input
                    {...register('first_name', validations.textField('First name'))}
                    onKeyDown={blockNonText}
                    placeholder="First name"
                    className={`pl-10 ${getInputCls(errors.first_name, dirtyFields.first_name)}`}
                  />
                </div>
                {errors.first_name && <p className="text-red-500 text-xs mt-1">{errors.first_name.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Last Name *</label>
                <div className="relative">
                  <MdPerson className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
                  <input
                    {...register('last_name', validations.textField('Last name'))}
                    onKeyDown={blockNonText}
                    placeholder="Last name"
                    className={`pl-10 ${getInputCls(errors.last_name, dirtyFields.last_name)}`}
                  />
                </div>
                {errors.last_name && <p className="text-red-500 text-xs mt-1">{errors.last_name.message}</p>}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Email *</label>
              <div className="relative">
                <MdEmail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
                <input
                  {...register('email', validations.suzaEmail)}
                  type="email"
                  placeholder="user@suza.ac.tz"
                  className={`pl-10 ${getInputCls(errors.email, dirtyFields.email)}`}
                />
              </div>
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Phone</label>
                <div className="relative">
                  <MdPhone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
                  <input
                    {...register('phone', {
                      pattern: { value: /^[+\d\s\-()]+$/, message: 'Please enter a valid phone number.' },
                    })}
                    type="tel"
                    placeholder="+255..."
                    className={`pl-10 ${getInputCls(errors.phone, dirtyFields.phone)}`}
                  />
                </div>
                {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Department</label>
                <div className="relative">
                  <MdBusiness className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
                  <input
                    {...register('department')}
                    placeholder="e.g., Finance, HR, Operations"
                    className={`pl-10 ${getInputCls(errors.department, dirtyFields.department)}`}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Role *</label>
              <select
                {...register('role', { required: 'Role is required' })}
                className={getInputCls(errors.role, dirtyFields.role)}
              >
                <option value="">Select role</option>
                <option value="admin">Administrator</option>
                <option value="hod">Head of Department</option>
                <option value="pt_coordinator">PT Coordinator</option>
                <option value="fyp_coordinator">Final Year Project Coordinator</option>
                <option value="academic_officer">Academic Officer</option>
              </select>
              {errors.role && <p className="text-red-500 text-xs mt-1">{errors.role.message}</p>}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 btn-primary text-sm"
              >
                {loading ? 'Creating...' : 'Create User'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false)
                  reset()
                }}
                className="flex-1 btn-secondary text-sm"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════════════════
          SUCCESS MODAL — Temporary Password Display
          ═══════════════════════════════════════════════════════════════════════ */}
      <AnimatePresence>
        {showSuccessModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            {/* Modal Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="relative w-full max-w-md bg-white dark:bg-dark-800 rounded-2xl shadow-2xl overflow-hidden"
            >
              {/* Header — Green success banner */}
              <div className="bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-8 text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.15, type: 'spring', stiffness: 200 }}
                  className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-white/30"
                >
                  <MdCheckCircle className="text-white text-3xl" />
                </motion.div>
                <h2 className="text-xl font-bold text-white">User Created Successfully</h2>
                {createdUser && (
                  <p className="text-emerald-100 text-sm mt-1">
                    {createdUser.name} — {ROLE_LABELS[createdUser.role] || createdUser.role}
                  </p>
                )}
              </div>

              {/* Body */}
              <div className="px-6 py-6 space-y-5">
                {/* User email info */}
                {createdUser && (
                  <div className="flex items-center gap-3 px-4 py-3 bg-slate-50 dark:bg-dark-700 rounded-xl">
                    <MdEmail className="text-primary-500 text-lg flex-shrink-0" />
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Account Email</p>
                      <p className="text-sm font-semibold text-slate-800 dark:text-white">{createdUser.email}</p>
                    </div>
                  </div>
                )}

                {/* Temporary Password Card */}
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-2.5 bg-amber-100 dark:bg-amber-900/30 border-b border-amber-200 dark:border-amber-700">
                    <MdLock className="text-amber-600 dark:text-amber-400 text-sm" />
                    <span className="text-xs font-bold text-amber-800 dark:text-amber-200 uppercase tracking-wide">
                      Temporary Password
                    </span>
                  </div>
                  <div className="px-4 py-4 flex items-center justify-between gap-3">
                    <code className="text-lg font-bold tracking-widest text-amber-900 dark:text-amber-100 select-all break-all">
                      {tempPassword}
                    </code>
                    <button
                      onClick={copyPassword}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-200 flex-shrink-0 ${
                        copied
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                          : 'bg-white dark:bg-dark-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-dark-600 border border-slate-200 dark:border-dark-600'
                      }`}
                    >
                      {copied ? <MdCheckCircle className="text-sm" /> : <MdContentCopy className="text-sm" />}
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>

                {/* Security Warning */}
                <div className="flex items-start gap-3 px-4 py-3 bg-blue-50 dark:bg-blue-900/15 border border-blue-200 dark:border-blue-800 rounded-xl">
                  <MdShield className="text-blue-500 text-lg flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-blue-800 dark:text-blue-200 mb-1">Security Notice</p>
                    <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
                      Please give this temporary password to the user securely.
                      This password will <strong>not be displayed again</strong> after closing this window.
                      The user will be required to change it on their first login.
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer — Action buttons */}
              <div className="px-6 pb-6 flex gap-3">
                <button
                  onClick={copyPassword}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    copied
                      ? 'bg-emerald-500 text-white'
                      : 'bg-primary-600 hover:bg-primary-700 text-white'
                  }`}
                >
                  {copied ? <MdCheckCircle /> : <MdContentCopy />}
                  {copied ? 'Copied to Clipboard' : 'Copy Password'}
                </button>
                <button
                  onClick={closeSuccessModal}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold bg-slate-100 dark:bg-dark-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-dark-600 transition-all duration-200"
                >
                  <MdClose />
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
