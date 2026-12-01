export function calculateDailyCost(quantity: number, pricePerLitre: number): number {
  return Math.round(quantity * pricePerLitre * 100) / 100
}

export function calculatePendingBalance(totalDelivered: number, totalPaid: number): number {
  return Math.round((totalDelivered - totalPaid) * 100) / 100
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`
}

export function getCurrentDate(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function getCurrentMonth(): string {
  return getCurrentDate().slice(0, 7)
}

export function getMonthDates(month: string): string[] {
  const [year, m] = month.split('-').map(Number)
  const daysInMonth = new Date(year, m, 0).getDate()
  return Array.from({ length: daysInMonth }, (_, i) => {
    const day = String(i + 1).padStart(2, '0')
    return `${month}-${day}`
  })
}
