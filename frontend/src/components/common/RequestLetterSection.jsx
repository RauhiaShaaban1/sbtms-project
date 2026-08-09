import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MdFilePresent, MdDownload, MdOpenInNew, MdAttachFile, MdClose } from 'react-icons/md'

function getFileName(url) {
  if (!url) return 'request_letter'
  return decodeURIComponent(url.split('/').pop().split('?')[0])
}

function isPdf(url) {
  return url?.toLowerCase().endsWith('.pdf')
}

function formatDate(d) {
  return d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
}

export default function RequestLetterSection({ request }) {
  const [showPreview, setShowPreview] = useState(false)

  if (!request) return null

  const letter     = request.request_letter
  const attachment = request.attachment
  const hasLetter  = !!letter
  const hasAttach  = !!attachment

  if (!hasLetter && !hasAttach) return null

  return (
    <div className="bg-white dark:bg-dark-800 rounded-2xl border border-slate-100 dark:border-dark-700 p-5 space-y-4 shadow-sm">
      <h2 className="font-semibold text-slate-800 dark:text-white text-sm uppercase tracking-wider flex items-center gap-2">
        <MdFilePresent className="text-primary-500" />
        Supporting Documents
      </h2>

      {/* Official Request Letter */}
      {hasLetter && (
        <div className="rounded-xl border border-primary-100 dark:border-primary-800/30 bg-primary-50/40 dark:bg-primary-900/5 p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-3 min-w-0">
              <MdFilePresent className="text-primary-500 text-xl flex-shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-primary-700 dark:text-primary-400 uppercase tracking-wider mb-0.5">
                  Official Request Letter
                </p>
                <p className="text-sm font-medium text-slate-800 dark:text-white truncate">{getFileName(letter)}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Uploaded {formatDate(request.created_at)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              {isPdf(letter) && (
                <button
                  onClick={() => setShowPreview(s => !s)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 hover:bg-primary-200 transition-colors"
                >
                  <MdOpenInNew className="text-sm" />
                  {showPreview ? 'Hide Preview' : 'Preview'}
                </button>
              )}
              <a
                href={letter}
                download
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-dark-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-dark-600 transition-colors"
              >
                <MdDownload className="text-sm" /> Download
              </a>
            </div>
          </div>

          {/* PDF inline preview */}
          <AnimatePresence>
            {showPreview && isPdf(letter) && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 480 }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden rounded-xl border border-primary-200 dark:border-primary-700/30"
              >
                <div className="flex items-center justify-between px-3 py-2 bg-slate-100 dark:bg-dark-700 border-b border-slate-200 dark:border-dark-600">
                  <p className="text-xs text-slate-500 font-medium">PDF Preview</p>
                  <div className="flex items-center gap-2">
                    <a href={letter} target="_blank" rel="noreferrer"
                      className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1">
                      <MdOpenInNew className="text-sm" /> Open in new tab
                    </a>
                    <button onClick={() => setShowPreview(false)} className="text-slate-400 hover:text-slate-600">
                      <MdClose className="text-sm" />
                    </button>
                  </div>
                </div>
                <iframe
                  src={letter}
                  title="Request Letter Preview"
                  className="w-full h-[432px] bg-white"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Additional Attachment */}
      {hasAttach && (
        <div className="flex items-center justify-between px-4 py-3 rounded-xl border border-slate-100 dark:border-dark-700 bg-slate-50 dark:bg-dark-750">
          <div className="flex items-center gap-3 min-w-0">
            <MdAttachFile className="text-slate-400 text-lg flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Additional Attachment</p>
              <p className="text-sm text-slate-700 dark:text-slate-300 truncate">{getFileName(attachment)}</p>
            </div>
          </div>
          <a
            href={attachment}
            download
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-dark-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-dark-600 transition-colors flex-shrink-0 ml-2"
          >
            <MdDownload className="text-sm" /> Download
          </a>
        </div>
      )}
    </div>
  )
}
