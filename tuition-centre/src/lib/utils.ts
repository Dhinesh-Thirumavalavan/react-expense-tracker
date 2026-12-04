export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

let idCounter = 0
export const uid = (p = 'id') => `${p}_${Date.now().toString(36)}${(idCounter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`

/** Local yyyy-mm-dd (not UTC) */
export const iso = (d: Date) => {
  const m = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}
export const today = () => iso(new Date())
export const addDays = (date: string, n: number) => {
  const d = parse(date)
  d.setDate(d.getDate() + n)
  return iso(d)
}
export const parse = (date: string) => {
  const [y, m, d] = date.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const daysBetween = (a: string, b: string) =>
  Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000)

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const fmtDate = (date: string, withYear = false) => {
  const d = parse(date)
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${withYear ? ` ${d.getFullYear()}` : ''}`
}
export const fmtDay = (date: string) => DAYS[parse(date).getDay()]
export const fmtMonth = (ym: string) => {
  const [y, m] = ym.split('-').map(Number)
  return `${MONTHS[m - 1]} ${y}`
}
export const monthName = (m: number) => MONTHS[m]
export const fmtRelative = (at: string) => {
  const diff = (Date.now() - new Date(at).getTime()) / 1000
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`
  const days = Math.floor(diff / 86400)
  if (days < 7) return `${days} d ago`
  return fmtDate(at.slice(0, 10))
}
export const inr = (n: number) => '₹' + n.toLocaleString('en-IN')
export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]!.toUpperCase())
    .join('')

/** Deterministic PRNG so seeded data is stable */
export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const avatarColors = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#0ea5e9', '#8b5cf6', '#ef4444', '#14b8a6']
export const colorFor = (s: string) => {
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return avatarColors[h % avatarColors.length]
}

export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
export const avg = (a: number[]) => (a.length ? sum(a) / a.length : 0)
export const round1 = (n: number) => Math.round(n * 10) / 10
