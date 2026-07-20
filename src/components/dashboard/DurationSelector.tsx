import type { Duration } from '../../types'

interface DurationSelectorProps {
  label: string
  value: Duration
  onChange: (d: Duration) => void
}

const OPTIONS: { label: string; value: Duration }[] = [
  { label: '1h', value: 1 },
  { label: '3h', value: 3 },
  { label: '6h', value: 6 },
  { label: '12h', value: 12 },
  { label: '24h', value: 24 },
]

export function DurationSelector({ label, value, onChange }: DurationSelectorProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-medium text-gray-500">{label}</span>
      <div className="flex items-center bg-gray-100 rounded-xl p-1 gap-0.5">
        {OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-all duration-150 ${
              value === opt.value
                ? 'bg-white text-purple-600 shadow-card font-semibold'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}
