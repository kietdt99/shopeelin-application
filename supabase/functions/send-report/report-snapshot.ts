export type ReportSnapshot = {
  timestamp: string
  content: {
    outstanding: number
    cycles: Array<{ id: string; label: string; starts_on: string; ends_on: string; amount: number }>
    plans: Array<{ id: string; name: string; total_amount: number; total_paid: number }>
  }
}

export function isReportSnapshot(value: unknown): value is ReportSnapshot {
  if (!value || typeof value !== 'object') return false
  const candidate = value as ReportSnapshot
  return typeof candidate.timestamp === 'string'
    && Boolean(candidate.content)
    && Number.isFinite(Date.parse(candidate.timestamp))
    && Number.isSafeInteger(candidate.content?.outstanding)
    && Array.isArray(candidate.content?.cycles)
    && candidate.content.cycles.every((cycle) => cycle
      && typeof cycle.id === 'string' && typeof cycle.label === 'string'
      && typeof cycle.starts_on === 'string' && typeof cycle.ends_on === 'string'
      && Number.isSafeInteger(cycle.amount))
    && Array.isArray(candidate.content?.plans)
    && candidate.content.plans.every((plan) => plan
      && typeof plan.id === 'string' && typeof plan.name === 'string'
      && Number.isSafeInteger(plan.total_amount) && Number.isSafeInteger(plan.total_paid))
}

export function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
    return `{${entries.map(([key, entry]) => `${JSON.stringify(key)}:${stableJson(entry)}`).join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}
