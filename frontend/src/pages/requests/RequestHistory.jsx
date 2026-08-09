import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { MdSearch, MdHistory, MdFilterList } from 'react-icons/md'
import { requestService } from '../../services'
import Badge from '../../components/common/Badge'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import { Link } from 'react-router-dom'

const fmt = (n) => `TZS ${Number(n || 0).toLocaleString()}`

export default function RequestHistory() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [status, setStatus]     = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const params = { ordering: '-created_at' }
        if (status) params.status = status
        if (search) params.search = search
        const r = await requestService.getAll(params)
        setRequests(r.data.results || r.data)
      } catch {}
      setLoading(false)
    }; load()
  }, [search, status])

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MdHistory className="text-primary-500" /> Request History
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">{requests.length} requests found</p>
        </div>
        <Link to="/requests/new" className="btn-primary text-sm">+ New Request</Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by purpose..." className="input-field pl-10" />
        </div>
        <select value={status} onChange={e => setStatus(e.target.value)} className="input-field sm:w-40">
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? <LoadingSpinner text="Loading requests..." /> : (
        requests.length === 0 ? (
          <div className="card text-center py-16">
            <MdHistory className="text-5xl text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">No requests found</p>
            <Link to="/requests/new" className="btn-primary text-sm mt-4 inline-flex">Submit First Request</Link>
          </div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-dark-700">
                  <tr>
                    <th className="table-header text-left">#</th>
                    <th className="table-header text-left">Activity</th>
                    <th className="table-header text-right">Amount (TZS)</th>
                    <th className="table-header text-left">Purpose</th>
                    <th className="table-header text-left">Status</th>
                    <th className="table-header text-left">Reviewed By</th>
                    <th className="table-header text-left">Comment</th>
                    <th className="table-header text-left">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((r, i) => (
                    <motion.tr key={r.id}
                      initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="hover:bg-slate-50 dark:hover:bg-dark-700/50 transition-colors"
                    >
                      <td className="table-cell text-slate-400">{i + 1}</td>
                      <td className="table-cell font-medium text-slate-700 dark:text-slate-300">{r.activity?.name}</td>
                      <td className="table-cell text-right font-semibold">{Number(r.amount).toLocaleString()}</td>
                      <td className="table-cell text-slate-500 max-w-xs">
                        <p className="truncate max-w-[200px]">{r.purpose}</p>
                      </td>
                      <td className="table-cell"><Badge status={r.status} /></td>
                      <td className="table-cell text-slate-500 text-xs">
                        {r.reviewed_by ? `${r.reviewed_by.first_name} ${r.reviewed_by.last_name}` : '—'}
                      </td>
                      <td className="table-cell text-slate-500 text-xs max-w-[160px]">
                        <p className="truncate">{r.review_comment || '—'}</p>
                      </td>
                      <td className="table-cell text-slate-400 text-xs whitespace-nowrap">
                        {new Date(r.created_at).toLocaleDateString()}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )
      )}
    </div>
  )
}
