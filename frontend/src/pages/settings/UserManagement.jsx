import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { MdPeople, MdEdit, MdDelete, MdSearch, MdCheck, MdClose, MdLockClock, MdLockOpen } from 'react-icons/md'
import { userService } from '../../services'
import Badge from '../../components/common/Badge'
import Modal from '../../components/common/Modal'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import CreateUser from './CreateUser'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'

const ROLES = [
  { value: 'admin',            label: 'Administrator' },
  { value: 'hod',              label: 'Head of Department' },
  { value: 'pt_coordinator',   label: 'PT Coordinator' },
  { value: 'fyp_coordinator',  label: 'Final Year Project Coordinator' },
  { value: 'academic_officer', label: 'Academic Officer' },
]
const roleColor = {
  admin:            'bg-primary-100 text-primary-700',
  hod:              'bg-violet-100 text-violet-700',
  pt_coordinator:   'bg-emerald-100 text-emerald-700',
  fyp_coordinator:  'bg-teal-100 text-teal-700',
  academic_officer: 'bg-sky-100 text-sky-700',
}

export default function UserManagement() {
  const [users, setUsers]         = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [editUser, setEditUser]   = useState(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [saving, setSaving]       = useState(false)
  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  const load = async () => {
    setLoading(true)
    try {
      const params = {}
      if (search) params.search = search
      if (roleFilter) params.role = roleFilter
      const r = await userService.getAll(params)
      setUsers(r.data.results || r.data)
    } catch {}
    setLoading(false)
  }
  useEffect(() => { load() }, [search, roleFilter])

  const openEdit   = (u) => { setEditUser(u); reset({ first_name: u.first_name, last_name: u.last_name, email: u.email, role: u.role, phone: u.phone || '', department: u.department || '', is_active: u.is_active }); setShowEditModal(true) }
  const closeEditModal = () => { setShowEditModal(false); setEditUser(null) }

  const onSubmit = async (data) => {
    setSaving(true)
    try {
      if (editUser) {
        await userService.update(editUser.id, data)
        toast.success('User updated!')
      }
      closeEditModal(); load()
    } catch (err) {
      const d = err.response?.data
      toast.error(typeof d === 'object' ? Object.values(d).flat().join(' ') : 'Operation failed.')
    }
    setSaving(false)
  }

  const handleToggle = async (u) => {
    try {
      await userService.update(u.id, { is_active: !u.is_active })
      toast.success(`User ${u.is_active ? 'deactivated' : 'activated'}!`)
      load()
    } catch { toast.error('Failed to update status.') }
  }

  const handleDelete = async (u) => {
    if (!confirm(`Delete user ${u.first_name} ${u.last_name}? This cannot be undone.`)) return
    try {
      await userService.delete(u.id)
      toast.success('User deleted.')
      load()
    } catch { toast.error('Failed to delete user.') }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <CreateUser onUserCreated={load} />

      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MdPeople className="text-primary-500" /> User Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">{users.length} registered users</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or email..." className="input-field pl-10" />
        </div>
        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="input-field sm:w-44">
          <option value="">All Roles</option>
          {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </div>

      {loading ? <LoadingSpinner text="Loading users..." /> : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-dark-700">
                <tr>
                  <th className="table-header text-left">User</th>
                  <th className="table-header text-left">Role</th>
                  <th className="table-header text-left">Department</th>
                  <th className="table-header text-left">Status</th>
                  <th className="table-header text-left">Password</th>
                  <th className="table-header text-left">Joined</th>
                  <th className="table-header text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u, i) => (
                  <motion.tr key={u.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
                    className="hover:bg-slate-50 dark:hover:bg-dark-700/50 transition-colors">
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-secondary-400 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {u.first_name?.[0]}{u.last_name?.[0]}
                        </div>
                        <div>
                          <p className="font-medium text-slate-800 dark:text-white text-sm">{u.first_name} {u.last_name}</p>
                          <p className="text-xs text-slate-400">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${roleColor[u.role]}`}>
                        {ROLES.find(r => r.value === u.role)?.label}
                      </span>
                    </td>
                    <td className="table-cell text-slate-500 text-xs">{u.department || '—'}</td>
                    <td className="table-cell">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${u.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    {/* Password status badge */}
                    <td className="table-cell">
                      {u.must_change_password ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700" title="Has not changed their temporary password yet">
                          <MdLockClock className="text-sm" /> Temporary
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700" title="Password has been set">
                          <MdLockOpen className="text-sm" /> Set
                        </span>
                      )}
                    </td>
                    <td className="table-cell text-slate-400 text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
                    <td className="table-cell">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => openEdit(u)} className="p-1.5 rounded-lg hover:bg-primary-50 text-primary-600 transition-colors" title="Edit">
                          <MdEdit className="text-sm" />
                        </button>
                        <button onClick={() => handleToggle(u)}
                          className={`p-1.5 rounded-lg transition-colors ${u.is_active ? 'hover:bg-red-50 text-red-500' : 'hover:bg-emerald-50 text-emerald-600'}`}
                          title={u.is_active ? 'Deactivate' : 'Activate'}>
                          {u.is_active ? <MdClose className="text-sm" /> : <MdCheck className="text-sm" />}
                        </button>
                        <button onClick={() => handleDelete(u)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition-colors" title="Delete">
                          <MdDelete className="text-sm" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      <Modal open={showEditModal} onClose={closeEditModal} title="Edit User">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">First Name</label>
              <input {...register('first_name', { required: true })} className="input-field" />
            </div>
            <div>
              <label className="label">Last Name</label>
              <input {...register('last_name', { required: true })} className="input-field" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Role</label>
              <select {...register('role')} className="input-field">
                {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Department</label>
              <input {...register('department')} className="input-field" placeholder="Department" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input {...register('is_active')} type="checkbox" id="is_active" className="w-4 h-4 text-primary-600" />
            <label htmlFor="is_active" className="text-sm">Active</label>
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="flex-1 btn-primary">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <button type="button" onClick={closeEditModal} className="flex-1 btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
