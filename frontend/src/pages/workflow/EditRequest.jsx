import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MdCheck, MdArrowBack, MdArrowForward, MdSend, MdDrafts,
  MdAttachFile, MdClose, MdFilePresent, MdWarning, MdAdd,
  MdEdit, MdDelete, MdInfo, MdDownload,
} from 'react-icons/md'
import toast from 'react-hot-toast'
import { workflowService } from '../../services'

const CATEGORY_MAP = {
  transport: 'Transport',
  accommodation: 'Accommodation',
  meals: 'Meals & Refreshments',
  materials: 'Training Materials & Supplies',
  facilitation: 'Training & Facilitation',
  communication: 'Communication & Internet',
  venue: 'Venue & Equipment',
  safety: 'Safety & Protective Equipment',
  administration: 'Administration & Documentation',
  insurance: 'Insurance/Medical & Emergency',
  other: 'Other',
}

function getFileName(url) {
  if (!url) return ''
  return url.split('/').pop().split('?')[0]
}

export default function EditRequest() {
  const { id } = useParams()
  const navigate = useNavigate()
  
  const [step, setStep] = useState(1) // 1: Details, 2: Budget, 3: Documents, 4: Review, 5: Success
  const [loading, setLoading] = useState(true)
  const [savingDraft, setSavingDraft] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [confirmModal, setConfirmModal] = useState(false)

  // Request & Budget ID
  const [requestId, setRequestId] = useState(null)
  const [refNumber, setRefNumber] = useState('')

  // Step 1: Basic Details
  const [details, setDetails] = useState({
    title: '',
    description: '',
    purpose: '',
    expected_date: '',
    justification: '',
  })

  // Step 2: Budget State
  const [budgetItems, setBudgetItems] = useState([])
  const [contingencyPercent, setContingencyPercent] = useState(5)
  const [showItemForm, setShowItemForm] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [itemForm, setItemForm] = useState({
    category: 'transport',
    description: '',
    unit: '',
    quantity: '',
    unit_cost: '',
  })

  // Step 3: Documents State
  const [requestLetter, setRequestLetter] = useState(null)
  const [attachment, setAttachment] = useState(null)
  const [existingLetterUrl, setExistingLetterUrl] = useState(null)
  const [existingAttachmentUrl, setExistingAttachmentUrl] = useState(null)
  const [letterError, setLetterError] = useState('')

  // Calculate Subtotal, Contingency, Grand Total
  const subtotal = budgetItems.reduce((sum, item) => sum + parseFloat(item.total_cost || 0), 0)
  const contingencyAmount = (subtotal * contingencyPercent) / 100
  const grandTotal = subtotal + contingencyAmount

  // Fetch Request & Budget Data on Mount
  useEffect(() => {
    if (id) {
      loadRequestData(id)
    }
  }, [id])

  const loadRequestData = async (reqId) => {
    setLoading(true)
    try {
      const res = await workflowService.getRequest(reqId)
      const r = res.data

      // Check status to ensure it can be edited
      if (!['draft', 'returned_by_hod', 'returned_by_admin', 'returned_from_ermax'].includes(r.status)) {
        // Wait, the status choices on models.py:
        // ('draft', 'Draft'), ('submitted', 'Submitted'), ('returned_from_ermax', 'Returned from ERMAX'), etc.
        // Let's allow editing if it's draft or status starts with 'rejected' or 'returned' or is draft
        const editableStatuses = ['draft', 'returned_from_ermax', 'rejected_by_admin', 'rejected_by_hod', 'rejected_by_ermax']
        if (!editableStatuses.includes(r.status)) {
          toast.error('This request cannot be edited in its current status.')
          navigate(`/workflow/requests/${reqId}`)
          return
        }
      }

      setRequestId(r.id)
      setRefNumber(r.reference_number || '')
      setDetails({
        title: r.title || '',
        description: r.description || '',
        purpose: r.purpose || '',
        expected_date: r.expected_date || '',
        justification: r.justification || '',
      })

      setExistingLetterUrl(r.request_letter || null)
      setExistingAttachmentUrl(r.attachment || null)

      // Load budget
      await fetchBudgetDetails(r.id)
    } catch (err) {
      console.error(err)
      toast.error('Failed to load request details.')
      navigate(-1)
    } finally {
      setLoading(false)
    }
  }

  const fetchBudgetDetails = async (reqId) => {
    try {
      const res = await workflowService.getBudget(reqId)
      setContingencyPercent(parseFloat(res.data.contingency_percent || 5))
      const itemsRes = await workflowService.getBudgetItems(reqId)
      setBudgetItems(itemsRes.data)
    } catch (err) {
      console.error('Failed to load budget details', err)
    }
  }

  // Handle Detail Inputs
  const handleDetailChange = (e) => {
    const { name, value } = e.target
    setDetails(prev => ({ ...prev, [name]: value }))
  }

  // Handle Budget Item Form Input
  const handleItemFormChange = (e) => {
    const { name, value } = e.target
    setItemForm(prev => ({ ...prev, [name]: value }))
  }

  // Validate Step 1 details
  const validateDetails = () => {
    return (
      details.title.trim() &&
      details.description.trim() &&
      details.purpose.trim() &&
      details.expected_date &&
      details.justification.trim()
    )
  }

  // Save/Update draft on backend
  const saveDraftRequest = async () => {
    if (!details.title.trim()) {
      toast.error('Activity Title is required to save.')
      return null
    }

    setSavingDraft(true)
    try {
      const fd = new FormData()
      fd.append('title', details.title)
      fd.append('description', details.description)
      fd.append('purpose', details.purpose)
      fd.append('expected_date', details.expected_date)
      fd.append('justification', details.justification)
      fd.append('estimated_budget', grandTotal.toString())

      if (requestLetter) {
        fd.append('request_letter', requestLetter)
      }
      if (attachment) {
        fd.append('attachment', attachment)
      }

      await workflowService.updateRequest(requestId, fd)
      toast.success('Changes saved successfully.')
      return requestId
    } catch (err) {
      console.error(err)
      const d = err.response?.data
      const msg = typeof d === 'object' ? Object.values(d).flat().join(' ') : 'Failed to save changes.'
      toast.error(msg)
      return null
    } finally {
      setSavingDraft(false)
    }
  }

  // Handle clicking Next from Step 1
  const handleNextFromDetails = async () => {
    if (!validateDetails()) {
      toast.error('Please fill in all required fields.')
      return
    }
    const id = await saveDraftRequest()
    if (id) {
      setStep(2)
      fetchBudgetDetails(id)
    }
  }

  // Budget Item Actions
  const handleAddOrEditItem = async (e) => {
    e.preventDefault()
    if (!itemForm.description.trim() || !itemForm.unit.trim() || !itemForm.quantity || !itemForm.unit_cost) {
      toast.error('Please fill in all fields.')
      return
    }
    setLoading(true)
    try {
      const data = {
        category: itemForm.category,
        description: itemForm.description,
        unit: itemForm.unit,
        quantity: parseFloat(itemForm.quantity),
        unit_cost: parseFloat(itemForm.unit_cost),
      }

      if (editingItem) {
        await workflowService.updateBudgetItem(requestId, editingItem.id, data)
        toast.success('Budget item updated.')
      } else {
        await workflowService.addBudgetItem(requestId, data)
        toast.success('Budget item added.')
      }

      // Reset form
      setItemForm({
        category: 'transport',
        description: '',
        unit: '',
        quantity: '',
        unit_cost: '',
      })
      setEditingItem(null)
      setShowItemForm(false)
      fetchBudgetDetails(requestId)
    } catch (err) {
      console.error(err)
      toast.error('Failed to save budget item.')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteItem = async (itemId) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return
    try {
      await workflowService.deleteBudgetItem(requestId, itemId)
      toast.success('Budget item deleted.')
      fetchBudgetDetails(requestId)
    } catch (err) {
      console.error(err)
      toast.error('Failed to delete item.')
    }
  }

  // Handle Contingency Percent Update
  const handleContingencyChange = async (val) => {
    const parsed = parseFloat(val) || 0
    setContingencyPercent(parsed)
    if (requestId) {
      try {
        await workflowService.updateBudget(requestId, { contingency_percent: parsed })
      } catch (err) {
        console.error(err)
      }
    }
  }

  // Step 3 Document uploads
  const handleFileChange = (e) => {
    const { name, files } = e.target
    const file = files[0] || null
    if (!file) return

    const ext = '.' + file.name.split('.').pop().toLowerCase()
    const allowed = ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png']
    if (!allowed.includes(ext)) {
      toast.error('Unsupported file format.')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB.')
      return
    }

    if (name === 'request_letter') {
      setRequestLetter(file)
      setLetterError('')
    } else {
      setAttachment(file)
    }
  }

  const handleNextFromBudget = async () => {
    if (budgetItems.length === 0) {
      toast.error('Please add at least one budget item.')
      return
    }
    await saveDraftRequest()
    setStep(3)
  }

  const handleNextFromDocuments = async () => {
    if (!requestLetter && !existingLetterUrl) {
      setLetterError('Official request letter is required.')
      toast.error('Please upload the official request letter.')
      return
    }
    await saveDraftRequest()
    setStep(4)
  }

  // Submit request finalization
  const handleFinalSubmit = async () => {
    setSubmitting(true)
    setConfirmModal(false)
    try {
      const res = await workflowService.submitRequest(requestId)
      setRefNumber(res.data.reference_number || `REQ-2026-${res.data.id}`)
      toast.success('Request submitted successfully!')
      setStep(5)
    } catch (err) {
      console.error(err)
      const d = err.response?.data
      const msg = typeof d === 'object' ? Object.values(d).flat().join(' ') : 'Submission failed.'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  // Format Helper
  const fmt = (val) => `TZS ${Number(val || 0).toLocaleString()}`

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div>
      </div>
    )
  }

  // Render Step 1: Basic Details
  const renderDetailsStep = () => (
    <div className="space-y-6">
      <div className="bg-white dark:bg-dark-800 rounded-2xl p-6 border border-slate-100 dark:border-dark-700 shadow-sm space-y-5">
        <div>
          <label className="label font-semibold">Activity Title *</label>
          <input
            type="text"
            name="title"
            value={details.title}
            onChange={handleDetailChange}
            placeholder="e.g. Annual Research Workshop 2026"
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="label font-semibold">Activity Description *</label>
          <textarea
            name="description"
            value={details.description}
            onChange={handleDetailChange}
            rows={4}
            placeholder="A detailed explanation of the activity..."
            className="input-field resize-none"
            required
          />
        </div>

        <div>
          <label className="label font-semibold">Purpose *</label>
          <textarea
            name="purpose"
            value={details.purpose}
            onChange={handleDetailChange}
            rows={3}
            placeholder="To promote research culture and knowledge sharing..."
            className="input-field resize-none"
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="label font-semibold">Expected Activity Date *</label>
            <input
              type="date"
              name="expected_date"
              value={details.expected_date}
              onChange={handleDetailChange}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="label font-semibold">Estimated Budget (TZS)</label>
            <input
              type="text"
              value={fmt(grandTotal)}
              disabled
              className="input-field bg-slate-50 dark:bg-dark-700 font-semibold text-slate-600 dark:text-slate-300"
            />
            <p className="text-xs text-slate-400 mt-1">Automatically calculated based on your budget items in Step 2.</p>
          </div>
        </div>

        <div>
          <label className="label font-semibold">Justification *</label>
          <textarea
            name="justification"
            value={details.justification}
            onChange={handleDetailChange}
            rows={3}
            placeholder="Why is this activity necessary for the department/university?"
            className="input-field resize-none"
            required
          />
        </div>
      </div>

      <div className="flex justify-between items-center">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="btn-secondary"
        >
          <MdArrowBack /> Cancel
        </button>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => saveDraftRequest()}
            disabled={savingDraft}
            className="btn-secondary"
          >
            {savingDraft ? 'Saving...' : 'Save Draft'}
          </button>
          <button
            type="button"
            onClick={handleNextFromDetails}
            className="btn-primary"
          >
            Next: Budget <MdArrowForward />
          </button>
        </div>
      </div>
    </div>
  )

  // Render Step 2: Budget Items
  const renderBudgetStep = () => (
    <div className="space-y-6">
      <div className="bg-white dark:bg-dark-800 rounded-2xl p-6 border border-slate-100 dark:border-dark-700 shadow-sm space-y-6">
        <div className="flex justify-between items-center flex-wrap gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Budget Items</h2>
            <p className="text-sm text-slate-500">Add all expected costs related to this activity.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingItem(null)
              setItemForm({
                category: 'transport',
                description: '',
                unit: '',
                quantity: '',
                unit_cost: '',
              })
              setShowItemForm(true)
            }}
            className="btn-primary py-2 px-3 text-sm flex items-center gap-1"
          >
            <MdAdd className="text-lg" /> Add Budget Item
          </button>
        </div>

        {/* Modal/Form to Add/Edit Budget Item */}
        <AnimatePresence>
          {showItemForm && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-5 rounded-xl bg-slate-50 dark:bg-dark-750 border border-slate-200 dark:border-dark-600 space-y-4"
            >
              <h3 className="font-semibold text-slate-800 dark:text-slate-200">
                {editingItem ? 'Edit Budget Item' : 'New Budget Item'}
              </h3>
              <form onSubmit={handleAddOrEditItem} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="label">Category *</label>
                  <select
                    name="category"
                    value={itemForm.category}
                    onChange={handleItemFormChange}
                    className="input-field"
                  >
                    {Object.entries(CATEGORY_MAP).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="label">Item/Description *</label>
                  <input
                    type="text"
                    name="description"
                    value={itemForm.description}
                    onChange={handleItemFormChange}
                    placeholder="e.g. Local transport"
                    className="input-field"
                    required
                  />
                </div>

                <div>
                  <label className="label">Unit *</label>
                  <input
                    type="text"
                    name="unit"
                    value={itemForm.unit}
                    onChange={handleItemFormChange}
                    placeholder="e.g. Trip, Day, Person"
                    className="input-field"
                    required
                  />
                </div>

                <div>
                  <label className="label">Quantity *</label>
                  <input
                    type="number"
                    name="quantity"
                    value={itemForm.quantity}
                    onChange={handleItemFormChange}
                    min="0.01"
                    step="0.01"
                    placeholder="e.g. 5"
                    className="input-field"
                    required
                  />
                </div>

                <div>
                  <label className="label">Unit Cost (TZS) *</label>
                  <input
                    type="number"
                    name="unit_cost"
                    value={itemForm.unit_cost}
                    onChange={handleItemFormChange}
                    min="0.01"
                    step="0.01"
                    placeholder="e.g. 50,000"
                    className="input-field"
                    required
                  />
                </div>

                <div className="md:col-span-3 flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowItemForm(false)}
                    className="btn-secondary py-2"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary py-2"
                  >
                    {loading ? 'Saving...' : 'Save Item'}
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Budget Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-dark-700 bg-slate-50 dark:bg-dark-850">
                <th className="p-3 text-xs font-bold text-slate-500 uppercase">Category</th>
                <th className="p-3 text-xs font-bold text-slate-500 uppercase">Description</th>
                <th className="p-3 text-xs font-bold text-slate-500 uppercase">Unit</th>
                <th className="p-3 text-xs font-bold text-slate-500 uppercase text-right">Qty</th>
                <th className="p-3 text-xs font-bold text-slate-500 uppercase text-right">Unit Cost</th>
                <th className="p-3 text-xs font-bold text-slate-500 uppercase text-right">Total</th>
                <th className="p-3 text-xs font-bold text-slate-500 uppercase text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {budgetItems.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-slate-400 dark:text-slate-500 text-sm">
                    No budget items added yet. Click "+ Add Budget Item" to begin.
                  </td>
                </tr>
              ) : (
                budgetItems.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100 dark:border-dark-750 hover:bg-slate-50/55">
                    <td className="p-3 text-sm text-slate-700 dark:text-slate-300 font-medium">
                      {item.category_display}
                    </td>
                    <td className="p-3 text-sm text-slate-600 dark:text-slate-400">
                      {item.description}
                    </td>
                    <td className="p-3 text-sm text-slate-500 dark:text-slate-500">
                      {item.unit}
                    </td>
                    <td className="p-3 text-sm text-slate-600 dark:text-slate-400 text-right font-mono">
                      {Number(item.quantity).toLocaleString()}
                    </td>
                    <td className="p-3 text-sm text-slate-600 dark:text-slate-400 text-right font-mono">
                      {Number(item.unit_cost).toLocaleString()}
                    </td>
                    <td className="p-3 text-sm text-slate-800 dark:text-slate-200 text-right font-bold font-mono">
                      {Number(item.total_cost).toLocaleString()}
                    </td>
                    <td className="p-3 text-center">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setItemForm({
                              category: item.category,
                              description: item.description,
                              unit: item.unit,
                              quantity: item.quantity,
                              unit_cost: item.unit_cost,
                            })
                            setEditingItem(item)
                            setShowItemForm(true)
                          }}
                          className="p-1.5 text-slate-500 hover:text-primary-500 rounded-lg hover:bg-slate-100 dark:hover:bg-dark-700"
                        >
                          <MdEdit />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item.id)}
                          className="p-1.5 text-slate-500 hover:text-red-500 rounded-lg hover:bg-slate-100 dark:hover:bg-dark-700"
                        >
                          <MdDelete />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Budget Totals Breakdown */}
        <div className="pt-4 border-t border-slate-100 dark:border-dark-700 flex justify-end">
          <div className="w-full md:w-80 space-y-3">
            <div className="flex justify-between text-sm text-slate-500 dark:text-slate-400">
              <span>Subtotal</span>
              <span className="font-semibold font-mono">{fmt(subtotal)}</span>
            </div>
            <div className="flex justify-between items-center text-sm text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-1.5">
                <span>Contingency</span>
                <input
                  type="number"
                  value={contingencyPercent}
                  onChange={(e) => handleContingencyChange(e.target.value)}
                  className="w-14 px-1.5 py-0.5 border border-slate-200 dark:border-dark-600 rounded text-center font-mono text-xs dark:bg-dark-750"
                  min="0"
                  max="100"
                />
                <span>%</span>
              </div>
              <span className="font-semibold font-mono">{fmt(contingencyAmount)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-slate-900 dark:text-white pt-2 border-t border-dashed border-slate-200 dark:border-dark-700">
              <span>Grand Total</span>
              <span className="font-mono text-primary-600 dark:text-primary-400">{fmt(grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-between">
        <button
          type="button"
          onClick={() => setStep(1)}
          className="btn-secondary"
        >
          <MdArrowBack /> Back: Basic Details
        </button>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => saveDraftRequest()}
            disabled={savingDraft}
            className="btn-secondary"
          >
            {savingDraft ? 'Saving...' : 'Save Draft'}
          </button>
          <button
            type="button"
            onClick={handleNextFromBudget}
            className="btn-primary"
          >
            Next: Documents <MdArrowForward />
          </button>
        </div>
      </div>
    </div>
  )

  // Render Step 3: Documents Upload
  const renderDocumentsStep = () => (
    <div className="space-y-6">
      <div className="bg-white dark:bg-dark-800 rounded-2xl p-6 border border-slate-100 dark:border-dark-700 shadow-sm space-y-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Required Documents</h2>
          <p className="text-sm text-slate-500">Please upload the required letters and supporting files (PDF, Word, or image up to 10MB).</p>
        </div>

        {/* Official Request Letter Upload */}
        <div className="rounded-2xl border-2 border-dashed border-primary-200 dark:border-primary-800/50 bg-primary-50/40 dark:bg-primary-900/5 p-5 space-y-3">
          <div className="flex items-start gap-3">
            <MdFilePresent className="text-2xl text-primary-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-white">
                Official Request Letter *
              </p>
              <p className="text-xs text-slate-500 dark:text-dark-400 mt-0.5">
                A formal request letter is required. Upload a PDF or Word document.
              </p>
            </div>
          </div>

          {/* Show existing letter if no new one chosen */}
          {existingLetterUrl && !requestLetter && (
            <div className="flex items-center justify-between bg-white dark:bg-dark-700 rounded-xl border border-emerald-250 dark:border-emerald-800/40 px-4 py-3 animate-fade-in">
              <div className="flex items-center gap-2 min-w-0">
                <MdAttachFile className="text-emerald-500 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-white truncate">{getFileName(existingLetterUrl)}</p>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400">Current uploaded letter</p>
                </div>
              </div>
              <a
                href={existingLetterUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-medium flex-shrink-0 ml-2"
              >
                <MdDownload /> Download
              </a>
            </div>
          )}

          {requestLetter ? (
            <div className="flex items-center justify-between bg-white dark:bg-dark-700 rounded-xl border border-slate-200 dark:border-dark-600 px-4 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <MdAttachFile className="text-primary-500 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-white truncate">{requestLetter.name}</p>
                  <p className="text-xs text-slate-400">{(requestLetter.size / 1024).toFixed(1)} KB (new file)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRequestLetter(null)}
                className="text-red-400 hover:text-red-600 transition-colors flex-shrink-0 ml-2"
              >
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
                {existingLetterUrl ? 'Replace request letter' : 'Click to upload request letter'}
              </span>
              <input type="file" name="request_letter" className="hidden" onChange={handleFileChange} accept=".pdf,.doc,.docx" />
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

        {/* Additional Supporting Documents (Optional) */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Additional Supporting Document (optional)
          </label>
          <div className="flex items-center gap-3 flex-wrap">
            {existingAttachmentUrl && !attachment && (
              <a
                href={existingAttachmentUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 font-medium"
              >
                <MdAttachFile /> Current supporting document
              </a>
            )}
            <label className="flex items-center gap-2 px-4 py-2.5 border-2 border-dashed border-slate-200 dark:border-dark-600 rounded-xl cursor-pointer hover:border-primary-400 transition-colors">
              <MdAttachFile className="text-slate-400" />
              <span className="text-sm text-slate-500 dark:text-dark-400">
                {attachment ? attachment.name : 'Replace supporting document'}
              </span>
              <input type="file" name="attachment" className="hidden" onChange={handleFileChange} accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" />
            </label>
            {attachment && (
              <button
                type="button"
                onClick={() => setAttachment(null)}
                className="text-red-400 hover:text-red-600"
              >
                <MdClose />
              </button>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1.5">PDF, Word, or image — max 10 MB</p>
        </div>
      </div>

      <div className="flex justify-between">
        <button
          type="button"
          onClick={() => setStep(2)}
          className="btn-secondary"
        >
          <MdArrowBack /> Back: Budget
        </button>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => saveDraftRequest()}
            disabled={savingDraft}
            className="btn-secondary"
          >
            {savingDraft ? 'Saving...' : 'Save Draft'}
          </button>
          <button
            type="button"
            onClick={handleNextFromDocuments}
            className="btn-primary"
          >
            Next: Review <MdArrowForward />
          </button>
        </div>
      </div>
    </div>
  )

  // Render Step 4: Review Request
  const renderReviewStep = () => (
    <div className="space-y-6">
      <div className="bg-white dark:bg-dark-800 rounded-2xl p-6 border border-slate-100 dark:border-dark-700 shadow-sm space-y-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Review Your Request</h2>
          <p className="text-sm text-slate-500">Please review all details before submitting.</p>
        </div>

        {/* Section 1: Basic details */}
        <div className="border-b border-slate-100 dark:border-dark-700 pb-5 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-semibold text-slate-800 dark:text-slate-200">Activity Information</h3>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-sm font-semibold text-primary-500 hover:text-primary-600 flex items-center gap-1"
            >
              <MdEdit /> Edit
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-slate-400 dark:text-slate-500">Activity Title</span>
              <p className="font-medium text-slate-800 dark:text-slate-200">{details.title}</p>
            </div>
            <div>
              <span className="text-slate-400 dark:text-slate-500">Activity Date</span>
              <p className="font-medium text-slate-800 dark:text-slate-200">{details.expected_date}</p>
            </div>
            <div className="md:col-span-2">
              <span className="text-slate-400 dark:text-slate-500">Activity Description</span>
              <p className="font-medium text-slate-700 dark:text-slate-300 leading-relaxed">{details.description}</p>
            </div>
            <div className="md:col-span-2">
              <span className="text-slate-400 dark:text-slate-500">Purpose</span>
              <p className="font-medium text-slate-700 dark:text-slate-300 leading-relaxed">{details.purpose}</p>
            </div>
            <div className="md:col-span-2">
              <span className="text-slate-400 dark:text-slate-500">Justification</span>
              <p className="font-medium text-slate-700 dark:text-slate-300 leading-relaxed">{details.justification}</p>
            </div>
          </div>
        </div>

        {/* Section 2: Budget items summary */}
        <div className="border-b border-slate-100 dark:border-dark-700 pb-5 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-semibold text-slate-800 dark:text-slate-200">Budget Summary</h3>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="text-sm font-semibold text-primary-500 hover:text-primary-600 flex items-center gap-1"
            >
              <MdEdit /> Edit
            </button>
          </div>
          <div className="space-y-2">
            {budgetItems.map((item) => (
              <div key={item.id} className="flex justify-between text-sm py-1 border-b border-slate-50 dark:border-dark-750">
                <div className="flex flex-col">
                  <span className="font-medium text-slate-800 dark:text-slate-200">{item.description}</span>
                  <span className="text-xs text-slate-400">{item.category_display} · {item.quantity} {item.unit} x {fmt(item.unit_cost)}</span>
                </div>
                <span className="font-semibold font-mono text-slate-800 dark:text-slate-200">{fmt(item.total_cost)}</span>
              </div>
            ))}
          </div>

          <div className="pt-2 flex justify-end">
            <div className="w-full md:w-80 space-y-2 text-sm">
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Subtotal</span>
                <span className="font-semibold font-mono">{fmt(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Contingency ({contingencyPercent}%)</span>
                <span className="font-semibold font-mono">{fmt(contingencyAmount)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 dark:text-white pt-1 border-t border-slate-100 dark:border-dark-700">
                <span>Grand Total</span>
                <span className="font-mono text-primary-600 dark:text-primary-400">{fmt(grandTotal)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Documents */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-semibold text-slate-800 dark:text-slate-200">Documents</h3>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="text-sm font-semibold text-primary-500 hover:text-primary-600 flex items-center gap-1"
            >
              <MdEdit /> Edit
            </button>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3 bg-slate-50 dark:bg-dark-750 p-3 rounded-xl border border-slate-100 dark:border-dark-700">
              <MdFilePresent className="text-2xl text-primary-500" />
              <div className="flex-1 min-w-0">
                <span className="text-xs text-slate-400">Official Request Letter</span>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                  {requestLetter ? requestLetter.name : (existingLetterUrl ? getFileName(existingLetterUrl) : 'None')}
                </p>
              </div>
            </div>

            {(attachment || existingAttachmentUrl) && (
              <div className="flex items-center gap-3 bg-slate-50 dark:bg-dark-750 p-3 rounded-xl border border-slate-100 dark:border-dark-700">
                <MdFilePresent className="text-2xl text-primary-500" />
                <div className="flex-1 min-w-0">
                  <span className="text-xs text-slate-400">Supporting Attachment</span>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                    {attachment ? attachment.name : (existingAttachmentUrl ? getFileName(existingAttachmentUrl) : 'None')}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-between">
        <button
          type="button"
          onClick={() => setStep(3)}
          className="btn-secondary"
        >
          <MdArrowBack /> Back: Documents
        </button>
        <button
          type="button"
          onClick={() => setConfirmModal(true)}
          disabled={submitting}
          className="btn-primary"
        >
          <MdSend /> Save & Resubmit
        </button>
      </div>
    </div>
  )

  // Render Step 5: Success Screen
  const renderSuccessStep = () => (
    <div className="max-w-md mx-auto text-center space-y-6 py-8">
      <div className="flex justify-center">
        <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-950/30 rounded-full flex items-center justify-center text-emerald-500 text-5xl shadow-sm border border-emerald-100 dark:border-emerald-900/50">
          <MdCheck className="stroke-2" />
        </div>
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Request Resubmitted Successfully!</h1>
        <p className="text-sm text-slate-500 dark:text-dark-400 max-w-sm mx-auto">
          Your activity request has been updated and resubmitted successfully. It is now awaiting review.
        </p>
      </div>

      {refNumber && (
        <div className="bg-slate-50 dark:bg-dark-800 rounded-2xl p-4 border border-slate-100 dark:border-dark-700">
          <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider block">Request Reference No.</span>
          <span className="text-xl font-bold text-primary-600 dark:text-primary-400 mt-1 block font-mono">{refNumber}</span>
        </div>
      )}

      <div className="flex flex-col gap-2 pt-2">
        <button
          type="button"
          onClick={() => navigate('/workflow/my-requests')}
          className="btn-primary justify-center"
        >
          View My Requests
        </button>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="btn-secondary justify-center"
        >
          Go to Dashboard
        </button>
      </div>
    </div>
  )

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      {step < 5 && (
        <div className="space-y-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Edit Activity Request</h1>
            <p className="text-slate-500 dark:text-dark-400 mt-0.5 text-sm">
              Update details, budgets, or supporting documents for your request.
            </p>
          </div>

          {/* Stepper progress indicator */}
          <div className="flex items-center justify-between py-4 bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 px-6 shadow-sm overflow-x-auto gap-4">
            {[
              { num: 1, label: 'Basic Details' },
              { num: 2, label: 'Budget' },
              { num: 3, label: 'Documents' },
              { num: 4, label: 'Review' },
            ].map((s) => (
              <div key={s.num} className="flex items-center gap-2 flex-shrink-0">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-200 ${
                  step === s.num
                    ? 'bg-primary-500 text-white shadow-sm ring-4 ring-primary-500/20'
                    : step > s.num
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-100 text-slate-400 dark:bg-dark-700 dark:text-dark-500'
                }`}>
                  {step > s.num ? <MdCheck className="text-base" /> : s.num}
                </div>
                <span className={`text-sm font-semibold transition-colors duration-200 ${
                  step === s.num
                    ? 'text-slate-800 dark:text-white'
                    : 'text-slate-400 dark:text-slate-500'
                }`}>
                  {s.label}
                </span>
                {s.num < 4 && (
                  <div className="w-8 md:w-16 h-0.5 bg-slate-100 dark:bg-dark-700 ml-2" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Steps Content switcher */}
      {step === 1 && renderDetailsStep()}
      {step === 2 && renderBudgetStep()}
      {step === 3 && renderDocumentsStep()}
      {step === 4 && renderReviewStep()}
      {step === 5 && renderSuccessStep()}

      {/* Confirmation Modal overlay */}
      <AnimatePresence>
        {confirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white dark:bg-dark-800 rounded-2xl p-6 shadow-xl border border-slate-100 dark:border-dark-700 max-w-sm w-full space-y-4"
            >
              <div className="flex justify-center text-amber-500 text-5xl">
                <MdInfo />
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Confirm Submission</h3>
                <p className="text-sm text-slate-500 dark:text-dark-400">
                  Are you sure you want to resubmit this request? You will not be able to edit it after submission unless it is returned for revision.
                </p>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmModal(false)}
                  className="btn-secondary flex-1 justify-center"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleFinalSubmit}
                  disabled={submitting}
                  className="btn-primary flex-1 justify-center bg-primary-500 hover:bg-primary-600 text-white"
                >
                  {submitting ? 'Submitting...' : 'Yes, Submit'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
