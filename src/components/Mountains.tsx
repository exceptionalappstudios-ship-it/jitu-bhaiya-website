/** Three layered ridgelines + summit flag, echoing the poster's mountain climb. Decorative. */
export function MountainBack() {
  return (
    <svg viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <path fill="#d5f0dc" d="M0 250 L150 190 L290 238 L470 120 L630 232 L790 158 L950 246 L1130 142 L1290 226 L1440 176 L1440 420 L0 420Z" />
      {/* summit flag */}
      <g transform="translate(470 120)">
        <line x1="0" y1="0" x2="0" y2="-46" stroke="#0b4a24" strokeWidth="3" strokeLinecap="round" />
        <path d="M0 -46 L34 -37 L0 -27Z" fill="#ffc41a" />
      </g>
    </svg>
  )
}

export function MountainMid() {
  return (
    <svg viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <path fill="#9bdba9" d="M0 300 L190 236 L360 292 L560 210 L740 290 L930 222 L1110 296 L1290 238 L1440 280 L1440 420 L0 420Z" />
    </svg>
  )
}

export function MountainFront() {
  return (
    <svg viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <path fill="#2ea84c" d="M0 350 C220 300 380 336 600 318 C820 300 1010 344 1220 316 C1330 302 1400 312 1440 322 L1440 420 L0 420Z" />
    </svg>
  )
}
