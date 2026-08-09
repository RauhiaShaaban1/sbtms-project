export default function ProgressBar({ value, max = 100, showLabel = true }) {
  const pct = Math.min((value / max) * 100, 100)
  const color = pct >= 90 ? 'bg-red-500'
              : pct >= 70 ? 'bg-amber-500'
              : 'bg-emerald-500'
  return (
    <div className="w-full">
      <div className="progress-bar">
        <div
          className={`progress-fill ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <p className={`text-xs font-medium mt-1 ${pct >= 90 ? 'text-red-600' : pct >= 70 ? 'text-amber-600' : 'text-emerald-600'}`}>
          {pct.toFixed(1)}% used
        </p>
      )}
    </div>
  )
}
