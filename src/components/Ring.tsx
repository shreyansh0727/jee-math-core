import type { ReactNode } from 'react'
import { useId } from 'react'

type RingProps = {
  size?: number
  stroke?: number
  value: number
  color?: string
  track?: string
  children?: ReactNode
  className?: string
  ariaLabel?: string
}

export function Ring({
  size = 148,
  stroke = 9,
  value,
  color = '#12352b',
  track = 'rgba(18,53,43,0.1)',
  children,
  className = '',
  ariaLabel,
}: RingProps) {
  const id = useId().replace(/:/g, '')
  const safe = Math.max(0, Math.min(1, value))
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const dash = circumference * safe

  return (
    <div
      className={`ring ${className}`.trim()}
      style={{ width: size, height: size }}
      role="img"
      aria-label={ariaLabel ?? `${Math.round(safe * 100)} percent`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <defs>
          <linearGradient id={`ring-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor={color} stopOpacity="0.68" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#ring-${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dasharray 500ms cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  )
}
