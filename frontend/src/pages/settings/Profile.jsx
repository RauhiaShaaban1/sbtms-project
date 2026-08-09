import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { MdPerson, MdSave } from 'react-icons/md'
import { useAuth } from '../../context/AuthContext'
import { userService } from '../../services'
import toast from 'react-hot-toast'
import { validations, blockNonText, getInputCls } from '../../utils/validation'

const ROLE_LABEL = {
  admin:            'Administrator',
  hod:              'Head of Department',
  pt_coordinator:   'PT Coordinator',
  fyp_coordinator:  'FYP Coordinator',
  academic_officer: 'Academic Officer',
}

const ROLE_COLOR = {
  admin:            'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300',
  hod:              'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300',
  pt_coordinator:   'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  fyp_coordinator:  'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300',
  academic_officer: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300',
}

export default function Profile() {
  const { user, updateUser } = useAuth()
  const [saving, setSaving]  = useState(false)
  const { register, handleSubmit, reset, formState: { errors, dirtyFields } } = useForm()

  useEffect(() => {
    if (user) {
      reset({
        first_name: user.first_name || '',
        last_name:  user.last_name  || '',
        phone:      user.phone      || '',
        department: user.department || '',
      })
    }
  }, [user, reset])

  const onProfile = async (data) => {
    setSaving(true)
    try {
      const fd = new FormData()
      Object.entries(data).forEach(([k, v]) => { if (v !== undefined && v !== null) fd.append(k, v) })
      const res = await userService.updateProfile(fd)
      updateUser({ ...user, ...res.data })
      toast.success('Profile updated successfully!')
    } catch {
      toast.error('Profile update failed.')
    } finally {
      setSaving(false)
    }
  }

  const roleLabel = ROLE_LABEL[user?.role] || user?.role
  const roleColor = ROLE_COLOR[user?.role] || 'bg-primary-100 text-primary-700'

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Profile</h1>
        <p className="text-sm text-slate-500 mt-0.5">Manage your personal account information</p>
      </div>

      {/* Profile Header Card */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card">
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white text-3xl font-bold shadow-lg flex-shrink-0">
            {user?.profile_image
              ? <img src={user.profile_image} alt="Avatar" className="w-full h-full rounded-2xl object-cover" />
              : <>{user?.first_name?.[0]}{user?.last_name?.[0]}</>
            }
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">{user?.first_name} {user?.last_name}</h2>
            <p className="text-slate-500 text-sm">{user?.email}</p>
            <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold ${roleColor}`}>
              {roleLabel}
            </span>
          </div>
        </div>
      </motion.div>

      {/* Personal Information Card */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card">
        <h3 className="font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
          <MdPerson className="text-primary-500" /> Personal Information
        </h3>
        <form onSubmit={handleSubmit(onProfile)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">First Name</label>
              <input
                {...register('first_name', validations.textField('First name'))}
                onKeyDown={blockNonText}
                className={getInputCls(errors.first_name, dirtyFields.first_name)}
              />
              {errors.first_name && <p className="text-red-500 text-xs mt-1">{errors.first_name.message}</p>}
            </div>
            <div>
              <label className="label">Last Name</label>
              <input
                {...register('last_name', validations.textField('Last name'))}
                onKeyDown={blockNonText}
                className={getInputCls(errors.last_name, dirtyFields.last_name)}
              />
              {errors.last_name && <p className="text-red-500 text-xs mt-1">{errors.last_name.message}</p>}
            </div>
          </div>

          <div>
            <label className="label">Email (Read Only)</label>
            <input value={user?.email || ''} disabled className="input-field opacity-60 cursor-not-allowed bg-slate-50 dark:bg-dark-700" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Phone Number</label>
              <input
                {...register('phone', {
                  pattern: { value: /^[+\d\s\-()]+$/, message: 'Please enter a valid phone number.' },
                })}
                placeholder="+255..."
                className={getInputCls(errors.phone, dirtyFields.phone)}
              />
              {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone.message}</p>}
            </div>
            <div>
              <label className="label">Department</label>
              <input
                {...register('department')}
                placeholder="e.g. Computer Science"
                className={getInputCls(errors.department, dirtyFields.department)}
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
              <MdSave /> {saving ? 'Saving Changes…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  )
}
