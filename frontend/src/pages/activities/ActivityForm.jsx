import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { MdSave, MdArrowBack } from 'react-icons/md'
import { activityService } from '../../services'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import { blockNonNumeric, getInputCls } from '../../utils/validation'

export default function ActivityForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const isEdit = Boolean(id)
  const [loading, setLoading]     = useState(false)
  const [fetching, setFetching]   = useState(isEdit)
  const { register, handleSubmit, reset, formState: { errors, dirtyFields } } = useForm({
    defaultValues: { status: 'pending_approval' },
  })

  useEffect(() => {
    if (!isEdit) return
    activityService.getById(id).then(r => {
      const a = r.data
      reset({
        name: a.name, description: a.description,
        start_date: a.start_date, end_date: a.end_date,
        status: a.status, allocated_budget: a.allocated_budget,
      })
      setFetching(false)
    }).catch(() => { toast.error('Failed to load activity'); setFetching(false) })
  }, [id])

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      if (isEdit) {
        await activityService.update(id, data)
        toast.success('Activity updated successfully!')
      } else {
        await activityService.create(data)
        toast.success('Activity created successfully!')
      }
      navigate('/activities')
    } catch (err) {
      const d = err.response?.data
      const msg = typeof d === 'object' ? Object.values(d).flat().join(' ') : 'Operation failed.'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  if (fetching) return <LoadingSpinner text="Loading activity..." />

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-dark-700 transition-colors">
          <MdArrowBack className="text-xl text-slate-600 dark:text-slate-300" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{isEdit ? 'Edit Activity' : 'New Activity'}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{isEdit ? 'Update activity details and budget' : 'Create an activity proposal for approval'}</p>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="label">Activity Name *</label>
            <input
              {...register('name', {
                required: 'Activity name is required.',
                minLength: { value: 3, message: 'Name must be at least 3 characters.' },
              })}
              placeholder="e.g. Annual Science Conference 2025"
              className={getInputCls(errors.name, dirtyFields.name)}
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="label">Description</label>
            <textarea
              {...register('description')}
              placeholder="Describe the activity, its purpose and objectives..."
              rows={4}
              className={`${getInputCls(errors.description, dirtyFields.description)} resize-none`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Start Date *</label>
              <input
                {...register('start_date', { required: 'Start date is required.' })}
                type="date"
                className={getInputCls(errors.start_date, dirtyFields.start_date)}
              />
              {errors.start_date && <p className="text-red-500 text-xs mt-1">{errors.start_date.message}</p>}
            </div>
            <div>
              <label className="label">End Date *</label>
              <input
                {...register('end_date', { required: 'End date is required.' })}
                type="date"
                className={getInputCls(errors.end_date, dirtyFields.end_date)}
              />
              {errors.end_date && <p className="text-red-500 text-xs mt-1">{errors.end_date.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Status</label>
              <select {...register('status')} className={getInputCls(errors.status, dirtyFields.status)}>
                <option value="draft">Draft</option>
                <option value="pending_approval">Submit for Approval</option>
                {user?.role === 'admin' && (
                  <>
                    <option value="submitted">Submitted</option>
                    <option value="approved">Approved</option>
                    <option value="returned">Returned</option>
                    <option value="rejected">Rejected</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </>
                )}
              </select>
            </div>
            <div>
              <label className="label">Allocated Budget (TZS) *</label>
              <input
                {...register('allocated_budget', {
                  required: 'Budget is required.',
                  min: { value: 1, message: 'Budget must be greater than 0.' },
                  validate: (v) => /^\d+(\.\d+)?$/.test(String(v)) || 'Please enter numbers only.',
                })}
                onKeyDown={blockNonNumeric}
                type="number"
                step="0.01"
                placeholder="0.00"
                className={getInputCls(errors.allocated_budget, dirtyFields.allocated_budget)}
              />
              {errors.allocated_budget && <p className="text-red-500 text-xs mt-1">{errors.allocated_budget.message}</p>}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
              {loading ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving...</> : <><MdSave /> {isEdit ? 'Update Activity' : 'Create Activity'}</>}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  )
}
