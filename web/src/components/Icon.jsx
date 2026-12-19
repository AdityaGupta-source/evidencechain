// Small inline stroke icons, so no icon library is needed.
const PATHS = {
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM8.5 12l2.5 2.5 4.5-5',
  upload: 'M12 16V4m0 0L7 9m5-5l5 5M4 20h16',
  fingerprint: 'M6 11a6 6 0 0112 0v2M9 20c-1-2-1.5-4-1.5-7V11a4.5 4.5 0 019 0v3c0 2 .3 3.5 1 5M12 11v3c0 3 .7 5 1.5 7',
  transfer: 'M4 8h13m0 0l-4-4m4 4l-4 4M20 16H7m0 0l4-4m-4 4l4 4',
  check: 'M5 13l4 4L19 7',
  alert: 'M12 9v4m0 4h.01M10.3 4l-8 14a2 2 0 001.7 3h16a2 2 0 001.7-3l-8-14a2 2 0 00-3.4 0z',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zm-7 9c0-4 3-6 7-6s7 2 7 6',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zm9 3l-4-4',
  gavel: 'M14 4l6 6m-9-3l6 6M12.500 5.500l-5 5 6 6 5-5M10 13l-7 7M4 21h9',
  folder: 'M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z',
  file: 'M7 3h7l5 5v13H7V3zm7 0v5h5M10 13h6m-6 4h6',
}

export default function Icon({ name, className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
