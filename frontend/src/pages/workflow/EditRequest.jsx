import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MdArrowBack, MdSend, MdAttachFile, MdClose, MdFilePresent, MdWarning, MdDownload } from 'react-icons/md'
import toast from 'react-hot-toast'
import { workflowService } from '../../services'

const LETTER_ALLOWED = ['.pdf', '.doc', '.docx']
const LETTER_ACCEPT  = '.pdf,.doc,.docx'
const MAX_BYTES      = 10 * 1024 * 1024

function validateLetter(file) {
  if (!file) return null
  const ext = '.' + file.name.split('.').pop().toLowerCase()
  if (!LETTER_ALLOWED.includes(ext)) return 'Only PDF and Word documents (.pdf, .doc, .docx) are allowed.'
  if (file.size > MAX_BYTES) return 'The request letter must not exceed 10 MB.'
  return null
}

function getFileName(url) {
  if (!url) return ''
  return url.split('/').pop().split('?')[0]
}

export default function EditRequest() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [letterError, setLetterError] = useState('')
  const [form, setForm] = useState({
    title: '', description: '', purpose: '',
    expected_date: '', estimated_budget: '', justification: '',
    request_letter: null, attachment: null,
  })
  const [existingLetter, setExistingLetter] = useState(null)
  const [existingAttachment, setExistingAttachment] = useState(null)

  useEffect(() => {
    workflowService.getRequest(id).then(res => {
      const r = res.data
      if (!['draft', 'returned_for_correction'].includes(r.status)) {
        toast.error('This request cannot be edited.')
        navigate(`/workflow/requests/${id}`)
        return
      }
      setForm({
        title: r.title, description: r.description, purpose: r.purpose,
        expected_date: r.expected_date, estimated_budget: r.estimated_budget,
        justification: r.justification, request_letter: null, attachment: null,
      })
      setExistingLetter(r.request_letter || null)
      setExistingAttachment(r.attachment || null)
      setLoading(false)
    }).catch(() => { toast.error('Failed to load request.'); navigate(-1) })
  }, [id])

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

  const handleSave = async (submit = false) => {
    if (submit) {
      const hasLetter = form.request_letter || existingLetter
      if (!hasLetter) {
        setLetterError('Please upload the official request letter before submitting your request.')
        return
      }
    }
    if (form.request_letter) {
      const err = validateLetter(form.request_letter)
      if (err) { setLetterError(err); return }
    }
    setSaving(true)
    try {
      await workflowService.updateRequest(id, buildFormData())
      if (submit) {
        await workflowService.submitRequest(id)
        toast.success('Request updated and resubmitted successfully!')
      } else {
        toast.success('Request saved.')
      }
      navigate(`/workflow/requests/${id}`)
    } catch (err) {
      const errors = err.response?.data
      if (errors && typeof errors === 'object') {
        const msg = Object.values(errors).flat().join(' ')
        toast.error(msg)
      } else {
        toast.error('Failed to save request.')
      }
    } finally { setSaving(false) }
  }

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary-500 border-t-transparent" />
    </div>
  )

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-slate-500 hover:text-primary-600 mb-2">
          <MdArrowBack /> Back
        </button>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Edit Activity Request</h1>
        <p className="text-slate-500 dark:text-dark-400 text-sm">Update your request and save or resubmit.</p>
      </div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-dark-800 rounded-2xl shadow-sm border border-slate-100 dark:border-dark-700 p-6 space-y-5">

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Activity Title <span className="text-red-500">*</span></label>
          <input type="text" name="title" required value={form.title} onChange={handleChange} className="input-field" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description <span className="text-red-500">*</span></label>
          <textarea name="description" required rows={3} value={form.description} onChange={handleChange} className="input-field resize-none" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Purpose <span className="text-red-500">*</span></label>
          <textarea name="purpose" required rows={2} value={form.purpose} onChange={handleChange} className="input-field resize-none" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Expected Date <span className="text-red-500">*</span></label>
            <input type="date" name="expected_date" required value={form.expected_date} onChange={handleChange} className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Estimated Budget (TZS) <span className="text-red-500">*</span></label>
            <input type="number" name="estimated_budget" required min="1" step="0.01" value={form.estimated_budget} onChange={handleChange} className="input-field" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Justification <span className="text-red-500">*</span></label>
          <textarea name="justification" required rows={3} value={form.justification} onChange={handleChange} className="input-field resize-none" />
        </div>

        {/* ── Official Request Letter ── */}
        <div className="rounded-2xl border-2 border-dashed border-primary-200 dark:border-primary-800/50 bg-primary-50/40 dark:bg-primary-900/5 p-5 space-y-3">
          <div className="flex items-start gap-3">
            <MdFilePresent className="text-2xl text-primary-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-white">
                Official Request Letter <span className="text-red-500">*</span>
              </p>
              <p className="text-xs text-slate-500 dark:text-dark-400 mt-0.5">PDF or Word document, max 10 MB.</p>
            </div>
          </div>

          {/* Show existing letter if no new one chosen */}
          {existingLetter && !form.request_letter && (
            <div className="flex items-center justify-between bg-white dark:bg-dark-700 rounded-xl border border-emerald-200 dark:border-emerald-800/40 px-4 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <MdAttachFile className="text-emerald-500 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-white truncate">{getFileName(existingLetter)}</p>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400">Current letter · uploaded</p>
                </div>
              </div>
              <a href={existingLetter} target="_blank" rel="noreferrer"
                className="flex items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-medium flex-shrink-0 ml-2">
                <MdDownload /> Download
              </a>
            </div>
          )}

          {form.request_letter ? (
            <div className="flex items-center justify-between bg-white dark:bg-dark-700 rounded-xl border border-slate-200 dark:border-dark-600 px-4 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <MdAttachFile className="text-primary-500 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-white truncate">{form.request_letter.name}</p>
                  <p className="text-xs text-slate-400">{(form.request_letter.size / 1024).toFixed(1)} KB · new file</p>
                </div>
              </div>
              <button type="button" onClick={() => { setForm(f => ({ ...f, request_letter: null })); setLetterError('') }}
                className="text-red-400 hover:text-red-600 flex-shrink-0 ml-2">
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
                {existingLetter ? 'Replace request letter' : 'Upload request letter'}
              </span>
              <input type="file" name="request_letter" className="hidden" onChange={handleChange} accept={LETTER_ACCEPT} />
            </label>
          )}

          {letterError && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-start gap-2 text-red-600 dark:text-red-400">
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
          <div className="flex items-center gap-3 flex-wrap">
            {existingAttachment && !form.attachment && (
              <a href={existingAttachment} target="_blank" rel="noreferrer"
                className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700">
                <MdAttachFile /> Current attachment
              </a>
            )}
            <label className="flex items-center gap-2 px-4 py-2.5 border-2 border-dashed border-slate-200 dark:border-dark-600 rounded-xl cursor-pointer hover:border-primary-400 transition-colors">
              <MdAttachFile className="text-slate-400" />
              <span className="text-sm text-slate-500">{form.attachment ? form.attachment.name : 'Replace attachment'}</span>
              <input type="file" name="attachment" className="hidden" onChange={handleChange} accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" />
            </label>
            {form.attachment && (
              <button type="button" onClick={() => setForm(f => ({ ...f, attachment: null }))} className="text-red-400 hover:text-red-600">
                <MdClose />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-dark-700">
          <button onClick={() => handleSave(false)} disabled={saving} className="btn-ghost text-sm">
            Save Changes
          </button>
          <button onClick={() => handleSave(true)} disabled={saving} className="btn-primary flex items-center gap-2 text-sm">
            <MdSend /> {saving ? 'Resubmitting…' : 'Save & Resubmit'}
          </button>
        </div>
      </motion.div>
    </div>
  )
}
