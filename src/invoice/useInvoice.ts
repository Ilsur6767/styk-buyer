import { useEffect, useState } from 'react'
import type { Buyer } from '../domain/buyer'
import type { Order } from '../domain/scenarios'
import type { InvoiceDocument } from './document'

async function readFont(weight: string) {
  const response = await fetch(`/fonts/roboto-${weight}.ttf`)
  if (!response.ok) throw new Error('Не удалось загрузить шрифт')
  const bytes = new Uint8Array(await response.arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(binary)
}

async function loadTools() {
  const [module, normal, bold] = await Promise.all([
    import('./document'),
    readFont('regular'),
    readFont('bold'),
  ])
  return { makeInvoice: module.makeInvoice, fonts: { normal, bold } }
}

// Only fonts and the renderer can be reused across buyers.
let tools: ReturnType<typeof loadTools> | undefined
type Result = { order: Order; buyer: Buyer; attempt: number } & (
  | { status: 'ready'; url: string; elements: InvoiceDocument['elements'] }
  | { status: 'error' }
)

export function useInvoice(order: Order, buyer: Buyer) {
  const [result, setResult] = useState<Result | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!order.invoice) return
    let disposed = false
    let url: string | undefined
    tools ??= loadTools()
    const loading = tools
    loading
      .then(({ makeInvoice, fonts }) => {
        if (disposed) return
        const { file, elements } = makeInvoice(order, buyer, fonts)
        url = URL.createObjectURL(file)
        setResult({ order, buyer, attempt, status: 'ready', url, elements })
      })
      .catch(() => {
        if (tools === loading) tools = undefined
        if (!disposed) setResult({ order, buyer, attempt, status: 'error' })
      })
    return () => {
      disposed = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [order, buyer, attempt])
  function retry() {
    setAttempt((n) => n + 1)
  }
  // Never expose the previous payer's link while the new file is being built.
  const current = result?.order === order && result.buyer === buyer && result.attempt === attempt
  return { document: current ? result : null, retry }
}
