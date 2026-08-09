import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { MdSend, MdArrowBack, MdAttachFile, MdInfo } from 'react-icons/md'
import { requestService, activityService } from '../../services'
import toast from 'react-hot-toast'
import { blockNonNumeric, getInputCls } from '../../utils/validation'

export default function CreateRequest() {
  const navigate = useNavigate()
  const [activities, setActivities] = useState([])
  const [selected, setSelected]     = useState(null)
  const [loading, setLoading]       = useState(false)
  const { register, handleSubmit, watch, formState: { errors, dirtyFields } } = useForm()
  const activityId = watch('activity_id')

  useEffect(() => {
    activityService.getAll({ status: 'approved' }).then(r => setActivities(r.data.results || r.data)).catch(() => {})
  }, [])

  useEffect(() => {
    if (activityId) {
      const a = activities.find(x => String(x.id) === String(activityId))
      setSelected(a || null)
    } else setSelected(null)
  }, [activityId, activities])

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      const fd = new FormData()
      fd.append('activity_id', data.activity_id)
      fd.append('amount', data.amount)
      fd.append('purpose', data.purpose)
      if (data.attachment?.[0]) fd.append('attachment', data.attachment[0])
      await requestService.create(fd)
      toast.success('Fund request submitted successfully!')
      navigate('/requests/history')
    } catch (err) {
      const d = err.response?.data
      const msg = typeof d === 'object' ? Object.values(d).flat().join(' ') : 'Failed to submit request.'
      toast.error(msg)
    } finally { setLoading(false) }
  }

  const fmt = (n) => `TZS ${Number(n || 0).toLocaleString()}`

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-dark-700 transition-colors">
          <MdArrowBack className="text-xl text-slate-600 dark:text-slate-300" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">New Fund Request</h1>
          <p className="text-sm text-slate-500 mt-0.5">Submit a request for activity funds</p>
        </div>
      </div>

      {/* Selected activity info */}
      {selected && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-xl bg-primary-50 border border-primary-200 dark:bg-primary-900/20 dark:border-primary-800/30">
          <div className="flex items-start gap-3">
            <MdInfo className="text-primary-500 text-xl flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-medium text-primary-800 dark:text-primary-300">{selected.name}</p>
              <div className="grid grid-cols-3 gap-4 mt-2 text-xs">
                <div><span className="text-primary-600 dark:text-primary-400">Allocated</span><br /><strong>{fmt(selected.allocated_budget)}</strong></div>
                <div><span className="text-primary-600 dark:text-primary-400">Used</span><br /><strong>{fmt(selected.total_approved_expenses)}</strong></div>
                <div><span className="text-emerald-600">Remaining</span><br /><strong className="text-emerald-700">{fmt(selected.remaining_balance)}</strong></div>
              </div>
              {selected.is_balance_locked && (
                <p className="text-amber-600 text-xs mt-2 font-medium">⚠ This activity's balance is locked.</p>
              )}
            </div>
          </div>
        </motion.div>
      )}

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="label">Select Activity *</label>
            <select
              {...register('activity_id', { required: 'Please select an activity.' })}
              className={getInputCls(errors.activity_id, dirtyFields.activity_id)}
            >
              <option value="">-- Select an approved activity --</option>
              {activities.map(a => (
                <option key={a.id} value={a.id}>{a.name} (Remaining: {fmt(a.remaining_balance)})</option>
              ))}
            </select>
            {errors.activity_id && <p className="text-red-500 text-xs mt-1">{errors.activity_id.message}</p>}
            {activities.length === 0 && (
              <p className="text-amber-600 text-xs mt-1">No approved activities are available for fund requests.</p>
            )}
          </div>

          <div>
            <label className="label">Requested Amount (TZS) *</label>
            <input
              {...register('amount', {
                required: 'Amount is required.',
                min: { value: 1, message: 'Amount must be greater than 0.' },
                validate: [
                  (v) => /^\d+(\.\d+)?$/.test(String(v)) || 'Please enter numbers only.',
                  (v) => !selected || Number(v) <= Number(selected.remaining_balance) || `Amount exceeds available balance (${fmt(selected.remaining_balance)}).`,
                ],
              })}
              onKeyDown={blockNonNumeric}
              type="number"
              step="0.01"
              placeholder="0.00"
              className={getInputCls(errors.amount, dirtyFields.amount)}
            />
            {errors.amount && <p className="text-red-500 text-xs mt-1">{errors.amount.message}</p>}
          </div>

          <div>
            <label className="label">Purpose / Reason *</label>
            <textarea
              {...register('purpose', {
                required: 'Purpose is required.',
                minLength: { value: 10, message: 'Please provide at least 10 characters.' },
              })}
              rows={4}
              placeholder="Describe the purpose and what the funds will be used for..."
              className={`${getInputCls(errors.purpose, dirtyFields.purpose)} resize-none`}
            />
            {errors.purpose && <p className="text-red-500 text-xs mt-1">{errors.purpose.message}</p>}
          </div>

          <div>
            <label className="label">Attachment / Receipt (optional)</label>
            <label className="flex items-center gap-3 p-3 border-2 border-dashed border-slate-200 dark:border-dark-600 rounded-xl cursor-pointer hover:border-primary-300 hover:bg-primary-50/50 dark:hover:bg-primary-900/10 transition-all group">
              <MdAttachFile className="text-2xl text-slate-400 group-hover:text-primary-500 transition-colors" />
              <div>
                <p className="text-sm text-slate-600 dark:text-slate-400 group-hover:text-primary-600">Click to upload receipt or supporting document</p>
                <p className="text-xs text-slate-400">PDF, JPG, PNG up to 10MB</p>
              </div>
              <input {...register('attachment')} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" />
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
              {loading
                ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Submitting...</>
                : <><MdSend /> Submit Request</>}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  )
}
