import type { Category } from '../core/model'

export function Logo() {
  return (
    <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path
        d="M3 30 16.3 6.8a4.25 4.25 0 0 1 7.4 0L37 30a3.2 3.2 0 0 1-2.78 4.8H28L16.2 14.3Z"
        fill="url(#prism)"
      />
      <path
        d="M3 30 16.3 6.8a4.25 4.25 0 0 1 7.4 0l1.41 2.47L10.6 34.8H5.8A3.2 3.2 0 0 1 3 30Z"
        fill="url(#prism2)"
      />
      <path d="M15 34.8 20 26l5.1 8.8Z" fill="#9777ff" />
      <defs>
        <linearGradient id="prism" x1="16" x2="32" y1="10" y2="35" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4328c4" />
          <stop offset="1" stopColor="#7856ff" />
        </linearGradient>
        <linearGradient id="prism2" x1="21" x2="8" y1="7" y2="35" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a28bff" />
          <stop offset="1" stopColor="#6541ee" />
        </linearGradient>
      </defs>
    </svg>
  )
}
export function Github() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .7a11.6 11.6 0 0 0-3.67 22.6c.58.11.79-.25.79-.56v-2.19c-3.23.7-3.91-1.38-3.91-1.38-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.71.08-.71 1.17.08 1.79 1.21 1.79 1.21 1.03 1.77 2.71 1.26 3.37.97.11-.75.41-1.26.74-1.55-2.58-.29-5.29-1.29-5.29-5.73 0-1.27.45-2.3 1.2-3.12-.12-.29-.52-1.48.12-3.08 0 0 .98-.31 3.19 1.19a11 11 0 0 1 5.8 0c2.21-1.5 3.19-1.19 3.19-1.19.64 1.6.24 2.79.12 3.08.74.82 1.19 1.85 1.19 3.12 0 4.46-2.72 5.44-5.31 5.73.42.36.79 1.07.79 2.16v3.19c0 .31.21.68.8.56A11.6 11.6 0 0 0 12 .7Z" />
    </svg>
  )
}

export function Illustration({ type }: { type: Category }) {
  const pts = [
    [13, 20],
    [38, 8],
    [68, 19],
    [86, 45],
    [63, 62],
    [25, 55],
    [8, 42],
  ]
  const graph = [
    [10, 42],
    [28, 14],
    [50, 34],
    [75, 11],
    [84, 49],
    [45, 61],
  ]
  return (
    <svg viewBox="0 0 96 72" className={'illustration ' + type} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={'ink-' + type} x1="0%" y1="0%" x2="35%" y2="100%">
          <stop stopColor="currentColor" stopOpacity=".48" />
          <stop offset="1" stopColor="currentColor" />
        </linearGradient>
      </defs>
      {type === 'sort' && (
        <g transform="translate(6,1)">
          {[19, 35, 25, 46, 57].map((h, i) => (
            <g key={i}>
              <rect
                x={i * 17}
                y={62 - h}
                width="11.8"
                height={h}
                rx="3.5"
                fill="url(#ink-sort)"
                opacity={[0.55, 0.87, 0.63, 1, 0.82][i]}
              />
            </g>
          ))}
          <path
            d="M4 28 20 12m-11 0h11v11"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
      {type === 'dp' && (
        <g transform="translate(15,6) skewX(-10)">
          {Array.from({ length: 20 }, (_, i) => {
            const x = i % 5,
              y = Math.floor(i / 5),
              active = [0, 1, 6, 12, 13, 19].includes(i)
            return (
              <rect
                key={i}
                x={x * 15}
                y={y * 15}
                width="12.5"
                height="12.5"
                rx="2.7"
                fill={active ? 'url(#ink-dp)' : 'currentColor'}
                fillOpacity={active ? 1 : 0.13 + (i % 3) * 0.06}
                stroke="currentColor"
                strokeOpacity={active ? 0.8 : 0.16}
                strokeWidth=".8"
              />
            )
          })}
        </g>
      )}
      {type === 'divide' && (
        <g stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round">
          <path
            d="M48 16V24H26V33M48 24H70V33M26 42V48H13V56M26 48H39V56M70 42V48H57V56M70 48H83V56"
            opacity=".72"
          />
          <g fill="url(#ink-divide)" stroke="none">
            <rect x="24" y="5" width="48" height="13" rx="4" />
            {[26, 70].map((x) => (
              <rect key={x} x={x - 15} y="31" width="30" height="12" rx="4" />
            ))}
            {[13, 39, 57, 83].map((x) => (
              <rect key={x} x={x - 8} y="55" width="16" height="12" rx="3" />
            ))}
          </g>
        </g>
      )}
      {type === 'fourier' && (
        <g stroke="currentColor" strokeLinecap="round">
          {Array.from({ length: 11 }, (_, i) => (
            <path
              key={i}
              d={`M 3 ${38 + i} C 22 ${39 - i * 3.8}, 27 ${20 + i * 6.2}, 43 ${36 + i} S 66 ${-24 + i * 6.4}, 75 ${25 + i * 2} Q 82 ${52 + i * 2} 94 ${32 + i * 0.3}`}
              strokeWidth={i === 0 || i === 10 ? 1.85 : 1.1}
              opacity={1 - i * 0.062}
            />
          ))}
        </g>
      )}
      {type === 'graph' && (
        <g stroke="currentColor" strokeWidth="2.4">
          {[
            [0, 1],
            [1, 2],
            [2, 3],
            [2, 4],
            [3, 4],
            [0, 2],
            [2, 5],
            [5, 4],
            [0, 5],
            [1, 3],
          ].map(([a, b], i) => (
            <path key={i} d={`M${graph[a]} L${graph[b]}`} opacity={i < 4 ? 0.9 : 0.45} />
          ))}
          {graph.map(([x, y], i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={i === 2 ? 7 : 5.7}
              fill={i === 3 || i === 5 ? 'var(--panel)' : 'currentColor'}
            />
          ))}
        </g>
      )}
      {type === 'geometry' && (
        <g stroke="currentColor" strokeWidth="2">
          <polygon
            points={pts.map((p) => p.join(',')).join(' ')}
            fill="currentColor"
            fillOpacity=".1"
            strokeLinejoin="round"
          />
          <path
            d="M13 20 63 62 68 19 25 55 38 8 86 45 8 42Z"
            strokeWidth="1.15"
            strokeDasharray="3 3"
            opacity=".56"
          />
          {pts.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="3.1" fill={i % 2 ? 'var(--panel)' : 'currentColor'} />
          ))}
          <circle cx="39" cy="32" r="2.5" fill="currentColor" stroke="none" />
          <circle cx="60" cy="40" r="2.5" fill="currentColor" stroke="none" />
        </g>
      )}
    </svg>
  )
}
