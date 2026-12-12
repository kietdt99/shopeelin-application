const exactOrigins = new Set([
  'http://127.0.0.1:5173',
  'http://localhost:5173',
  'https://shopeelin.vercel.app',
])

// Vercel Preview URLs are scoped to this project and Vercel team. Do not accept
// arbitrary *.vercel.app origins; that would allow unrelated deployments.
const previewHostname = /^shopeelin-git-[a-z0-9-]+-kiet-dos-projects-5487deb1\.vercel\.app$/i

export function isAllowedReportOrigin(origin: string): boolean {
  if (exactOrigins.has(origin)) return true
  try {
    const parsed = new URL(origin)
    return parsed.protocol === 'https:'
      && parsed.origin === origin
      && previewHostname.test(parsed.hostname)
  } catch {
    return false
  }
}
