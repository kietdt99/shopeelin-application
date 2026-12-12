import { useId, useState } from 'react'
import debtIllustration from '../assets/sen-vuon-debt-illustration-v2.webp'
import femalePortrait from '../assets/sen-vuon-avatar-female-chibi.png'
import malePortrait from '../assets/sen-vuon-avatar-male-chibi.png'

export type SenVuonPortraitKind = 'female' | 'male'

export function SenVuonLotusArt({ className = 'preview-lotus-art' }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  return <svg className={className} viewBox="0 0 360 150" aria-hidden="true">
    <defs>
      <linearGradient id={`${id}-lotus-water`} x1="0" x2="1" y1="0" y2="1"><stop stopColor="#e7fbf1"/><stop offset=".52" stopColor="#a9e6cf"/><stop offset="1" stopColor="#69c6ab"/></linearGradient>
      <linearGradient id={`${id}-lotus-petal`} x1="0" x2=".8" y1="0" y2="1"><stop stopColor="#fffafd"/><stop offset=".48" stopColor="#ffc7d9"/><stop offset="1" stopColor="#e86e9b"/></linearGradient>
      <linearGradient id={`${id}-lotus-leaf`} x1="0" x2="1" y1="0" y2="1"><stop stopColor="#b3e69a"/><stop offset=".5" stopColor="#62bc7b"/><stop offset="1" stopColor="#21835d"/></linearGradient>
    </defs>
    <path d="M0 116c48-21 91-26 139-5 57-42 116-47 221-13v52H0Z" fill={`url(#${id}-lotus-water)`}/>
    <path d="M0 104c41-14 75-13 110-1m84-17c42-17 84-16 132-1" fill="none" stroke="#72b985" strokeWidth="13" strokeLinecap="round" opacity=".2"/>
    <path d="M-10 130c43-13 86-10 130 3m34-10c46-17 100-15 149 1m7-14c20-6 40-5 62 2" fill="none" stroke="#f2fffa" strokeWidth="2" opacity=".78"/>
    <path d="M8 142c26-7 53-7 82 0m30-9c21-5 43-4 64 2m105 7c21-7 41-6 62 1" fill="none" stroke="#fff" strokeWidth="1.4" opacity=".72"/>
    <ellipse cx="273" cy="133" rx="42" ry="5" fill="#fff" opacity=".28"/><ellipse cx="183" cy="135" rx="39" ry="4" fill="#fff" opacity=".42"/>
    <path d="M48 124c35-28 70-28 103 0-35 26-69 26-103 0Zm115 2c34-31 70-32 108-5-34 29-69 31-108 5Z" fill={`url(#${id}-lotus-leaf)`}/>
    <path d="M128 124 72 116m78 10 64-14m-34 12 71-2" stroke="#d8f3c9" strokeWidth="1.8" opacity=".9"/>
    <path d="M217 125c-19-27-44-42-73-44 11 31 35 48 73 44Zm-1 1c29-31 62-43 98-34-19 32-51 45-98 34Z" fill={`url(#${id}-lotus-leaf)`}/>
    <path d="M220 124c-8-11-13-25-14-39m9 40 51-28m30 1 9 24" fill="none" stroke="#daf3d5" strokeWidth="1.5" opacity=".92"/>
    <path d="M243 91c-25-22-31-47-19-73 28 13 39 35 19 73Zm4-2c-9-36 2-62 28-80 18 29 10 54-28 80Zm2 3c14-37 39-53 72-50-5 34-27 51-72 50Zm-4-1c-34-14-47-38-38-68 31 8 46 29 38 68Z" fill={`url(#${id}-lotus-petal)`} stroke="#fff8fb" strokeWidth="1.4"/>
    <path d="M248 91c-9-20-7-39 1-59 11 19 12 39-1 59Z" fill="#f5a7c0"/><circle cx="247" cy="83" r="8" fill="#f6ba49"/><circle cx="244" cy="81" r="2" fill="#fff2b4"/><circle cx="251" cy="84" r="2" fill="#fff2b4"/>
    <path d="M250 103c-4 13-5 22-4 34" fill="none" stroke="#3c9b68" strokeWidth="4" strokeLinecap="round"/>
    <g transform="translate(143 105) scale(.43)"><path d="M0 0c-22-20-25-41-14-61 22 10 30 28 14 61Zm2-2c-6-28 2-49 22-63 13 23 8 43-22 63Zm2 3c12-29 31-42 57-39-4 27-22 41-57 39Zm-5 0c-28-11-38-30-30-54 25 6 37 23 30 54Z" fill={`url(#${id}-lotus-petal)`} stroke="#fff8fb" strokeWidth="2"/><circle cx="5" cy="-4" r="7" fill="#f6ba49"/><path d="M4 8v30" stroke="#3c9b68" strokeWidth="5" strokeLinecap="round"/></g>
    <path d="M18 134c12-4 28-4 42 0m101 5c13-4 28-4 41 0m95-10c11-3 22-3 34 0" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".82"/>
  </svg>
}


export function SenVuonDebtIllustration({ className = '' }: { className?: string }) {
  return <img className={`sen-vuon-debt-illustration${className ? ` ${className}` : ''}`} src={debtIllustration} alt="" aria-hidden="true" />
}

const localInstallmentImages: Array<{ matches: RegExp; src: string }> = [
  { matches: /s25\s*ultra/i, src: 'https://www.duchuymobile.com/images/variant_image/82/samsung-galaxy-s25-ultra-xanh-titan.jpg' },
  { matches: /macbook\s*pro/i, src: 'https://laptopkimanh.vn/upload/image/product/macbook-pro-16-m5-2.jpg' },
  { matches: /vinfast\s*feliz/i, src: 'https://xebaonam.com/mediacenter/media/images/1155/products/1155/1072/s500_500/screenshot22-1774576776.png' },
]

function isLocalSupabaseDevelopment() {
  if (!import.meta.env.DEV) return false
  try {
    const hostname = new URL(import.meta.env.VITE_SUPABASE_URL).hostname
    return hostname === '127.0.0.1' || hostname === 'localhost'
  } catch {
    return false
  }
}

export function SenVuonProductImage({ productName }: { productName?: string }) {
  const [imageFailed, setImageFailed] = useState(false)
  const localImage = isLocalSupabaseDevelopment() && productName
    ? localInstallmentImages.find(({ matches }) => matches.test(productName))?.src
    : undefined

  if (localImage && !imageFailed) return <img className="sen-vuon-product-image sen-vuon-product-image--photo" src={localImage} alt="" aria-hidden="true" loading="lazy" onError={() => setImageFailed(true)} />

  return <svg className="sen-vuon-product-image sen-vuon-product-image--generic" viewBox="0 0 160 112" aria-hidden="true">
    <ellipse cx="80" cy="96" rx="48" ry="7" fill="#d9e9dc" />
    <path d="m43 40 37-21 38 21v43L80 104 43 83z" fill="#f8e8ee" stroke="#d888a5" strokeWidth="3" strokeLinejoin="round" />
    <path d="m43 40 37 21 38-21M80 61v43" fill="none" stroke="#d888a5" strokeWidth="3" strokeLinejoin="round" />
    <path d="M80 28c-10-14-22-6-15 3l15 15 15-15c7-9-5-17-15-3Z" fill="#e98bab" />
    <path d="M32 88c10-9 21-10 33-3-10 10-21 11-33 3Zm63 0c10-9 21-10 33-3-10 10-21 11-33 3Z" fill="#82bc8a" />
  </svg>
}

export function SenVuonPortraitAsset({ kind }: { kind: SenVuonPortraitKind }) {
  return <img className={`sen-vuon-portrait-asset sen-vuon-portrait-asset--${kind}`} src={kind === 'female' ? femalePortrait : malePortrait} alt="" aria-hidden="true" />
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
