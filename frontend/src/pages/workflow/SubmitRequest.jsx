import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MdSend, MdDrafts, MdAttachFile, MdClose, MdFilePresent, MdWarning } from 'react-icons/md'
import toast from 'react-hot-toast'
import { workflowService } from '../../services'

const LETTER_ALLOWED = ['.pdf', '.doc', '.docx']
const LETTER_ACCEPT  = '.pdf,.doc,.docx'
const MAX_BYTES      = 10 * 1024 * 1024  // 10 MB

function validateLetter(file) {
  if (!file) return 'Please upload the official request letter before submitting your request.'
  const ext = '.' + file.name.split('.').pop().toLowerCase()
  if (!LETTER_ALLOWED.includes(ext)) return 'Only PDF and Word documents (.pdf, .doc, .docx) are allowed.'
  if (file.size > MAX_BYTES) return 'The request letter must not exceed 10 MB.'
  return null
}

export default function SubmitRequest() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [letterError, setLetterError] = useState('')
  const [form, setForm] = useState({
    title: '',
    description: '',
    purpose: '',
    expected_date: '',
    estimated_budget: '',
    justification: '',
    request_letter: null,
    attachment: null,
  })

  const handleChange = (e) => {
    const { name, value, files } = e.target
    if (files) {
      const file = files[0] || null
      setForm(f => ({ ...f, [name]: file }))
      if (name === 'request_letter') setLetterError(validateLetter(file) || '')
    } else {
      setForm(f => ({ ...f, [name]: value }))
    }
  }

  const buildFormData = () => {
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => {
      if (v !== null && v !== '') fd.append(k, v)
    })
    return fd
  }

  const handleSaveDraft = async () => {
    if (!form.title.trim()) { toast.error('Title is required to save a draft.'); return }
    setLoading(true)
    try {
      await workflowService.createRequest(buildFormData())
      toast.success('Draft saved successfully.')
      navigate('/workflow/my-requests')
    } catch (err) {
      const errors = err.response?.data
      const msg = typeof errors === 'string'
        ? errors
        : (errors?.detail || errors?.error || (errors && typeof errors === 'object' ? Object.entries(errors).map(([k, v]) => `${Array.isArray(v) ? v[0] : v}`).join(' ') : 'Failed to save draft.'))
      toast.error(msg)
    } finally { setLoading(false) }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const err = validateLetter(form.request_letter)
    if (err) { setLetterError(err); return }
    setLoading(true)
    try {
      const res = await workflowService.createRequest(buildFormData())
      const { id } = res.data
      await workflowService.submitRequest(id)
      toast.success('Request submitted successfully! The HOD has been notified.')
      navigate('/workflow/my-requests')
    } catch (err) {
      const errors = err.response?.data
      const msg = typeof errors === 'string'
        ? errors
        : (errors?.detail || errors?.error || (errors && typeof errors === 'object' ? Object.entries(errors).map(([k, v]) => `${Array.isArray(v) ? v[0] : v}`).join(' ') : (err.message || 'Failed to submit request.')))
      toast.error(msg)
    } finally { setLoading(false) }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Submit Activity Request</h1>
        <p className="text-slate-500 dark:text-dark-400 mt-1 text-sm">
          Fill in the details below. Your request will be reviewed by the Head of Department before any activity is created.
        </p>
      </div>

      <motion.form
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={handleSubmit}
        className="bg-white dark:bg-dark-800 rounded-2xl shadow-sm border border-slate-100 dark:border-dark-700 p-6 space-y-5"
      >
        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Activity Title <span className="text-red-500">*</span>
          </label>
          <input type="text" name="title" required value={form.title} onChange={handleChange}
            placeholder="e.g. Annual Research Workshop 2026" className="input-field" />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Activity Description <span className="text-red-500">*</span>
          </label>
          <textarea name="description" required rows={3} value={form.description} onChange={handleChange}
            placeholder="Describe the activity in detail..." className="input-field resize-none" />
        </div>

        {/* Purpose */}
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Purpose <span className="text-red-500">*</span>
          </label>
          <textarea name="purpose" required rows={2} value={form.purpose} onChange={handleChange}
            placeholder="What is the main purpose of this activity?" className="input-field resize-none" />
        </div>

        {/* Expected Date + Estimated Budget */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Expected Activity Date <span className="text-red-500">*</span>
            </label>
            <input type="date" name="expected_date" required value={form.expected_date}
              onChange={handleChange} className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Estimated Budget (TZS) <span className="text-red-500">*</span>
            </label>
            <input type="number" name="estimated_budget" required min="1" step="0.01"
              value={form.estimated_budget} onChange={handleChange} placeholder="0.00" className="input-field" />
          </div>
        </div>

        {/* Justification */}
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Justification <span className="text-red-500">*</span>
          </label>
          <textarea name="justification" required rows={3} value={form.justification} onChange={handleChange}
            placeholder="Explain why this activity is necessary and how it supports SUZA's mission..."
            className="input-field resize-none" />
        </div>

        {/* ── Official Request Letter (REQUIRED) ── */}
        <div className="rounded-2xl border-2 border-dashed border-primary-200 dark:border-primary-800/50 bg-primary-50/40 dark:bg-primary-900/5 p-5 space-y-3">
          <div className="flex items-start gap-3">
            <MdFilePresent className="text-2xl text-primary-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-white">
                Official Request Letter <span className="text-red-500">*</span>
              </p>
              <p className="text-xs text-slate-500 dark:text-dark-400 mt-0.5">
                A formal request letter is required. Upload a PDF or Word document (max 10 MB).
              </p>
            </div>
          </div>

          {form.request_letter ? (
            <div className="flex items-center justify-between bg-white dark:bg-dark-700 rounded-xl border border-slate-200 dark:border-dark-600 px-4 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <MdAttachFile className="text-primary-500 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-white truncate">{form.request_letter.name}</p>
                  <p className="text-xs text-slate-400">{(form.request_letter.size / 1024).toFixed(1)} KB</p>
                </div>
              </div>
              <button type="button" onClick={() => { setForm(f => ({ ...f, request_letter: null })); setLetterError('') }}
                className="text-red-400 hover:text-red-600 transition-colors flex-shrink-0 ml-2">
                <MdClose />
              </button>
            </div>
          ) : (
            <label className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl cursor-pointer border-2 transition-all ${
              letterError
                ? 'border-red-300 bg-red-50 dark:bg-red-900/10 dark:border-red-700/50'
                : 'border-slate-200 dark:border-dark-600 bg-white dark:bg-dark-700 hover:border-primary-400'
            }`}>
              <MdAttachFile className={letterError ? 'text-red-400' : 'text-slate-400'} />
              <span className={`text-sm ${letterError ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-dark-400'}`}>
                Click to upload request letter
              </span>
              <input type="file" name="request_letter" className="hidden" onChange={handleChange} accept={LETTER_ACCEPT} />
            </label>
          )}

          {letterError && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="flex items-start gap-2 text-red-600 dark:text-red-400">
              <MdWarning className="flex-shrink-0 mt-0.5" />
              <p className="text-xs">{letterError}</p>
            </motion.div>
          )}
        </div>

        {/* Optional attachment */}
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            Additional Supporting Document <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 px-4 py-2.5 border-2 border-dashed border-slate-200 dark:border-dark-600 rounded-xl cursor-pointer hover:border-primary-400 transition-colors">
              <MdAttachFile className="text-slate-400" />
              <span className="text-sm text-slate-500 dark:text-dark-400">
                {form.attachment ? form.attachment.name : 'Click to attach a file'}
              </span>
              <input type="file" name="attachment" className="hidden" onChange={handleChange}
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" />
            </label>
            {form.attachment && (
              <button type="button" onClick={() => setForm(f => ({ ...f, attachment: null }))}
                className="text-red-400 hover:text-red-600">
                <MdClose />
              </button>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1">PDF, Word, or image — max 10 MB</p>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-dark-700">
          <button type="button" onClick={handleSaveDraft} disabled={loading}
            className="btn-ghost flex items-center gap-2">
            <MdDrafts /> Save as Draft
          </button>
          <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2">
            <MdSend /> {loading ? 'Submitting…' : 'Submit Request'}
          </button>
        </div>
      </motion.form>
    </div>
  )
}
