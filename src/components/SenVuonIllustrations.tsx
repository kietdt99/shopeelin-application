import { useId } from 'react'

export type SenVuonProductKind = 'headphones' | 'watch' | 'tablet'
export type SenVuonPortraitKind = 'female' | 'male'

export function SenVuonProductIllustration({ kind }: { kind: SenVuonProductKind }) {
  const title = kind === 'headphones' ? 'Tai nghe màu hồng' : kind === 'watch' ? 'Đồng hồ thông minh màu hồng' : 'Máy tính bảng màu hồng'

  return <svg className={`sen-vuon-product-art sen-vuon-product-art--${kind}`} viewBox="0 0 160 112" role="img" aria-label={title}>
    <ellipse cx="80" cy="96" rx="51" ry="8" fill="#dfc3d0" opacity=".48" />
    {kind === 'headphones' && <g strokeLinecap="round" strokeLinejoin="round">
      <path d="M40 65V49a40 40 0 0 1 80 0v16" fill="none" stroke="#8e536f" strokeWidth="11" />
      <path d="M42 62V49a38 38 0 0 1 76 0v13" fill="none" stroke="#f3b3ca" strokeWidth="7" />
      <rect x="31" y="56" width="24" height="39" rx="11" fill="#e685a9" stroke="#fff5f8" strokeWidth="4" />
      <rect x="105" y="56" width="24" height="39" rx="11" fill="#e685a9" stroke="#fff5f8" strokeWidth="4" />
      <rect x="36" y="62" width="14" height="26" rx="7" fill="#f9d8e4" />
      <rect x="110" y="62" width="14" height="26" rx="7" fill="#f9d8e4" />
    </g>}
    {kind === 'watch' && <g strokeLinejoin="round">
      <path d="M63 15q17-10 34 0l5 22H58zM58 75h44l-5 22q-17 10-34 0z" fill="#e797b2" stroke="#c97898" strokeWidth="2" />
      <rect x="48" y="30" width="64" height="55" rx="17" fill="#d184a0" />
      <rect x="53" y="33" width="54" height="49" rx="14" fill="#f8e6ed" stroke="#fff" strokeWidth="3" />
      <rect x="58" y="38" width="44" height="39" rx="10" fill="#fff8fb" />
      <path d="M80 45c-7-10-18-2-12 6l12 13 12-13c6-8-5-16-12-6z" fill="#e887a8" />
      <path d="M64 70h32" stroke="#81b69a" strokeWidth="3" strokeLinecap="round" />
    </g>}
    {kind === 'tablet' && <g strokeLinejoin="round">
      <path d="m46 27 76 5-9 60-74-5z" fill="#d18ba6" />
      <path d="m36 23 78 4-8 61-77-5z" fill="#fff" stroke="#8e536f" strokeWidth="3" />
      <path d="m41 29 67 3-6 49-66-4z" fill="#fae6ee" />
      <path d="M49 68c11-16 22-18 31-7s17 8 25-5l-3 25-53-3z" fill="#f1b7cc" />
      <path d="M54 53c7-10 13-8 17 0" fill="none" stroke="#c97699" strokeWidth="3" strokeLinecap="round" />
      <circle cx="74" cy="83" r="2" fill="#9c657c" />
    </g>}
    <path d="M21 24c8-5 12-4 17 0-7 0-10 3-12 8-1-4-2-6-5-8zM130 20c5-4 10-4 15-1-6 1-9 4-10 8-1-3-2-5-5-7z" fill="#91c9a8" />
  </svg>
}

export function SenVuonPortraitIllustration({ kind }: { kind: SenVuonPortraitKind }) {
  const gradientId = `sen-vuon-portrait-${useId().replace(/:/g, '')}`
  const isFemale = kind === 'female'

  return <svg className={`sen-vuon-portrait-art sen-vuon-portrait-art--${kind}`} viewBox="0 0 96 96" role="img" aria-label={isFemale ? 'Minh họa Bé Lin' : 'Minh họa Admin hoặc Tester'}>
    <defs><linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1"><stop stopColor={isFemale ? '#fff0f6' : '#eaf7f0'} /><stop offset="1" stopColor={isFemale ? '#f5c8dc' : '#c9e8d5'} /></linearGradient></defs>
    <circle cx="48" cy="48" r="48" fill={`url(#${gradientId})`} />
    <path d="M16 96c2-19 14-30 32-30s30 11 32 30" fill={isFemale ? '#e887a9' : '#4a9a72'} />
    <path d="M27 44c-3-17 5-29 21-29 17 0 24 12 21 30l-4 16H31z" fill={isFemale ? '#49363f' : '#344c43'} />
    <path d="M31 42c0-14 7-22 17-22s17 8 17 22v12c0 13-8 21-17 21s-17-8-17-21z" fill="#f3c7a9" />
    {isFemale
      ? <><path d="M31 43c-2-17 7-29 19-29 12 0 20 9 19 25-6-1-11-5-15-11-4 7-11 12-23 15z" fill="#533c48" /><path d="M25 31c-6-10-2-19 7-21-2 8 0 14 7 18z" fill="#533c48" /><path d="M22 27c-2-7 2-12 8-13-1 6-3 10-8 13z" fill="#745165" /><path d="M67 28c7-2 11 2 12 8-6-1-10-3-12-8z" fill="#e987ab" /><circle cx="75" cy="25" r="4" fill="#e987ab" /><path d="M40 51h2m12 0h2" stroke="#634750" strokeWidth="2.2" strokeLinecap="round" /><path d="M44 61q4 4 8 0" fill="none" stroke="#b55f78" strokeWidth="2" strokeLinecap="round" /><path d="M38 53c2-2 5-2 7 0m6 0c2-2 5-2 7 0" fill="none" stroke="#ad6575" strokeWidth="1.5" strokeLinecap="round" /></>
      : <><path d="M31 41c-1-12 5-23 18-23 10 0 17 6 17 18-6-1-13-5-16-10-4 7-10 12-19 15z" fill="#344c43" /><path d="M38 53h3m14 0h3" stroke="#42594f" strokeWidth="2.2" strokeLinecap="round" /><path d="M43 63q5 3 10 0" fill="none" stroke="#a35f65" strokeWidth="2" strokeLinecap="round" /><path d="M31 43c-2 7-1 17 4 22" fill="none" stroke="#344c43" strokeWidth="5" strokeLinecap="round" /></>}
    <path d="M34 78q14 9 28 0l8 18H26z" fill={isFemale ? '#f8dbe6' : '#f8fffb'} />
    <path d="M44 82h8l-4 8z" fill={isFemale ? '#c65c84' : '#247a52'} />
  </svg>
}
