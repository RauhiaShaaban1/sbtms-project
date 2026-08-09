import { MdCheck, MdClose } from 'react-icons/md'

const STEPS = [
  { key: 'submitted',    number: 1, label: 'Submitted',        description: 'Applicant submits the request.' },
  { key: 'admin_review', number: 2, label: 'Admin Review',     description: 'Administrator reviews and forwards the request to HOD.' },
  { key: 'hod_review',   number: 3, label: 'HOD Review',       description: 'Head of Department reviews the request.' },
  { key: 'ermax',        number: 4, label: 'ERMAX Submission', description: 'Admin submits the approved request to ERMAX.' },
  { key: 'payment',      number: 5, label: 'Payment Request',  description: 'Admin generates the payment request.' },
  { key: 'completed',    number: 6, label: 'Completed',        description: 'Request has been fully processed.' },
]

function getStepState(stepIndex, currentStatus) {
  if (!currentStatus || currentStatus === 'draft') {
    return 'pending'
  }

  const TERMINAL_NEGATIVE = ['rejected_by_admin', 'rejected_by_hod', 'rejected_by_ermax']

  const ACTIVE_STEP_INDEX = {
    submitted:                 1, // Admin Review is active
    under_admin_review:        1,
    sent_to_hod:               2, // HOD Review is active
    approved_by_hod:           3, // ERMAX Submission is active
    sent_to_ermax:             3,
    ermax_processing:          3,
    returned_from_ermax:       4, // Payment Request is active
    payment_request_generated: 4,
    ready_for_payment:         4,
    completed:                 6, // All 6 steps completed
    rejected_by_admin:         1,
    rejected_by_hod:           2,
    rejected_by_ermax:         3,
  }

  const activeIndex = ACTIVE_STEP_INDEX[currentStatus] ?? 0
  const isNegative = TERMINAL_NEGATIVE.includes(currentStatus)

  if (stepIndex < activeIndex) {
    return 'done'
  }
  if (stepIndex === activeIndex) {
    if (currentStatus === 'completed') return 'done'
    if (isNegative) return 'error'
    return 'active'
  }
  return 'pending'
}

export default function StatusTimeline({ status }) {
  return (
    <div className="py-1">
      <div className="flex flex-col space-y-0">
        {STEPS.map((step, i) => {
          const state = getStepState(i, status)
          const isLast = i === STEPS.length - 1

          let circleCls = ''
          let lineCls = ''
          let titleCls = ''
          let descCls = ''
          let badge = null

          if (state === 'done') {
            circleCls = 'bg-emerald-500 text-white border-2 border-emerald-500 shadow-sm'
            lineCls = 'bg-emerald-500'
            titleCls = 'text-slate-900 dark:text-white font-bold'
            descCls = 'text-slate-500 dark:text-slate-400'
            badge = (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                Completed
              </span>
            )
          } else if (state === 'active') {
            circleCls = 'bg-blue-600 text-white border-2 border-blue-600 ring-4 ring-blue-100 dark:ring-blue-900/40 shadow-md'
            lineCls = 'bg-slate-200 dark:bg-dark-600'
            titleCls = 'text-blue-600 dark:text-blue-400 font-bold'
            descCls = 'text-slate-700 dark:text-slate-300'
            badge = (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 animate-pulse">
                In Progress
              </span>
            )
          } else if (state === 'error') {
            circleCls = 'bg-red-500 text-white border-2 border-red-500 shadow-sm'
            lineCls = 'bg-slate-200 dark:bg-dark-600'
            titleCls = 'text-red-600 dark:text-red-400 font-bold'
            descCls = 'text-red-700 dark:text-red-300'
            badge = (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300">
                Rejected
              </span>
            )
          } else {
            // pending
            circleCls = 'bg-slate-100 dark:bg-dark-700 text-slate-400 dark:text-slate-500 border-2 border-slate-200 dark:border-dark-600'
            lineCls = 'bg-slate-200 dark:bg-dark-600'
            titleCls = 'text-slate-500 dark:text-slate-400 font-semibold'
            descCls = 'text-slate-400 dark:text-dark-400'
          }

          return (
            <div key={step.key} className="relative flex items-start gap-3.5">
              {/* Indicator Column: Circle & Line */}
              <div className="flex flex-col items-center flex-shrink-0 self-stretch">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-200 z-10 ${circleCls}`}>
                  {state === 'done' ? (
                    <MdCheck className="text-base font-bold" />
                  ) : state === 'error' ? (
                    <MdClose className="text-base font-bold" />
                  ) : (
                    step.number
                  )}
                </div>
                {!isLast && (
                  <div className={`w-0.5 flex-1 my-1 rounded-full min-h-[32px] transition-colors duration-200 ${lineCls}`} />
                )}
              </div>

              {/* Content Column: Title, Badge & Description */}
              <div className={`flex-1 min-w-0 ${!isLast ? 'pb-6' : 'pb-1'}`}>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h4 className={`text-sm leading-tight ${titleCls}`}>
                    {step.label}
                  </h4>
                  {badge}
                </div>
                <p className={`text-xs mt-1 leading-relaxed ${descCls}`}>
                  {step.description}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
