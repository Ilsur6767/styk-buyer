// An unmatched request has no price, amount or supplier fields.
export interface RequestLine {
  id: number
  clientName: string
  quantity: number
  unit: string
}

export type Pending = RequestLine & { status: 'pending' }
export type Matched = RequestLine & {
  status: 'matched'
  supplierName: string
  supplierSku: string
  unitPriceKopecks: number
  shippingEta: string | null
}

export type Line = Pending | Matched
export type Invoice = {
  number: string
  filename: string
  payment: 'unpaid' | 'paid'
}

// Before a document exists there can be no payment status.
export type Processing =
  | { stage: 'received' | 'matching'; invoice: null }
  | { stage: 'partial' | 'ready'; invoice: Invoice }

export type Stage = Processing['stage']

export function lineTotal(item: Matched) {
  return item.quantity * item.unitPriceKopecks
}

export function summarize(lines: readonly Line[]) {
  const pending = lines.filter((line) => line.status === 'pending')
  const matched = lines.filter((line) => line.status === 'matched')
  return {
    count: lines.length,
    pending,
    matched,
    totalKopecks: matched.reduce((sum, item) => sum + lineTotal(item), 0),
  }
}

export type Filter = 'all' | Line['status']

export function filterLines(lines: readonly Line[], filter: Filter, search: string) {
  const needle = search.trim().toLowerCase()
  return lines.filter((line) => {
    if (filter !== 'all' && line.status !== filter) return false
    const terms = [line.clientName]
    if (line.status === 'matched') terms.push(line.supplierSku, line.supplierName)
    return terms.some((term) => term.toLowerCase().includes(needle))
  })
}
