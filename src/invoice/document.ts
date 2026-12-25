import { jsPDF } from 'jspdf'
import source from '../data/order.json'
import type { Buyer } from '../domain/buyer'
import { lineTotal } from '../domain/order'
import { type Order, orderNumber } from '../domain/scenarios'

type FontFiles = { normal: string; bold: string }
type Block = { kind: 'rect'; x: number; y: number; width: number; height: number; color: string }
type Text = {
  kind: 'text'
  x: number
  y: number
  value: string
  size: number
  bold: boolean
  right: boolean
  color: string
}
export type Element = Block | Text
export interface InvoiceDocument {
  file: Blob
  elements: Element[]
}

const ink = '#242521'
const muted = '#595a54'
const orange = '#ff581c'
const currency = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const amount = (value: number) => currency.format(value / 100).replaceAll('\u00a0', ' ')

// Share line breaks and coordinates between the selectable PDF text and the on-screen preview.
export function makeInvoice(order: Order, buyer: Buyer, fonts: FontFiles): InvoiceDocument {
  const { invoice, matched, pending, totalKopecks } = order
  if (!invoice) throw new Error('Счёт ещё не выставлен')
  const pdf = new jsPDF({ unit: 'pt', format: 'a4', compress: true, putOnlyUsedFonts: true })
  for (const style of ['normal', 'bold'] as const) {
    const filename = `Roboto-${style}.ttf`
    pdf.addFileToVFS(filename, fonts[style])
    pdf.addFont(filename, 'Roboto', style)
  }
  pdf.setProperties({
    title: `Счёт №${invoice.number} · СТЫК`,
    author: 'СТЫК',
    subject: `Заявка №${orderNumber}`,
  })
  const elements: Element[] = []
  function bar(x: number, y: number, width: number, height: number, color: string) {
    elements.push({ kind: 'rect', x, y, width, height, color })
    pdf.setFillColor(color).rect(x, y, width, height, 'F')
  }
  function text(
    x: number,
    y: number,
    value: string,
    size = 10,
    bold = false,
    right = false,
    color = ink,
  ) {
    elements.push({ kind: 'text', x, y, value, size, bold, right, color })
    pdf
      .setFont('Roboto', bold ? 'bold' : 'normal')
      .setFontSize(size)
      .setTextColor(color)
    pdf.text(value, x, y, { align: right ? 'right' : 'left' })
  }
  function paragraph(x: number, y: number, value: string, width: number, size = 10, bold = false) {
    pdf.setFont('Roboto', bold ? 'bold' : 'normal').setFontSize(size)
    const lines: string[] = pdf.splitTextToSize(value, width)
    for (const line of lines) {
      text(x, y, line, size, bold)
      y += size + 2
    }
    return y + 3
  }

  // Letterhead
  for (const [x, y, w, h] of [
    [0, 0, 6, 22],
    [6, 0, 5, 7],
    [6, 15, 5, 7],
    [22, 0, 6, 22],
    [17, 0, 5, 7],
    [17, 15, 5, 7],
    [10, 9, 8, 4],
  ] as const)
    bar(34 + x, 37 + y, w, h, orange)
  text(69, 56, 'СТЫК', 21, true)
  text(561, 53, 'ЛИЧНЫЙ КАБИНЕТ ПОКУПАТЕЛЯ', 9, false, true, muted)
  bar(34, 77, 527, 1, ink)
  text(34, 118, `Счёт №${invoice.number}`, 24, true)
  text(561, 115, `Заявка №${orderNumber}`, 12, false, true)
  text(
    34,
    144,
    pending.length ? 'Счёт по подобранным позициям' : 'Итоговый счёт',
    11,
    true,
    false,
    '#a6370b',
  )

  text(561, 144, 'Поставщик   ООО «СТЫК»', 10, false, true, muted)
  text(34, 176, 'ПЛАТЕЛЬЩИК', 9, false, false, muted)
  const y = paragraph(34, 195, buyer.name, 304, 12, true)
  text(34, y, `ИНН ${buyer.inn}${buyer.kpp ? `   /   КПП ${buyer.kpp}` : ''}`)
  const payerEnd = paragraph(34, y + 15, buyer.address, 304)
  text(357, 176, 'КОНТАКТЫ ПОКУПАТЕЛЯ', 9, false, false, muted)
  let contactEnd = 195
  if (buyer.contact) contactEnd = paragraph(357, contactEnd, buyer.contact, 202, 10, true)
  if (buyer.phone) contactEnd = paragraph(357, contactEnd, buyer.phone, 202)
  contactEnd = paragraph(357, contactEnd, buyer.email, 202)

  // Use the available page height for long legal names and addresses.
  const tableTop = Math.max(260, payerEnd + 6, contactEnd + 6)
  const rowHeight = Math.min(32, (635 - tableTop - 26) / matched.length)
  if (rowHeight < 23) throw new Error('Сократите реквизиты для печати на одном листе.')
  bar(34, tableTop, 527, 26, ink)
  for (const [x, label] of [
    [42, '№'],
    [65, 'Товар поставщика'],
    [401, 'Кол-во'],
    [473, 'Цена, руб.'],
    [553, 'Сумма, руб.'],
  ] as const) {
    text(x, tableTop + 17, label, 9, true, x > 300, '#ffffff')
  }
  matched.forEach((row, i) => {
    const baseline = tableTop + 26 + rowHeight * (i + 0.5) + 3
    text(42, baseline, String(row.id), 9, false, false, muted)
    pdf.setFont('Roboto', 'normal').setFontSize(10)
    const lines: string[] = pdf.splitTextToSize(row.supplierName, 281)
    lines.forEach((line, j) => {
      text(65, baseline + 11 * j - 5.5 * (lines.length - 1), line)
    })
    text(401, baseline, `${row.quantity} ${row.unit}`, 10, false, true)
    text(473, baseline, amount(row.unitPriceKopecks), 10, false, true)
    text(553, baseline, amount(lineTotal(row)), 10, true, true)
    bar(34, tableTop + 26 + rowHeight * (i + 1), 527, 0.5, '#d4d4cb')
  })

  bar(34, 648, 527, 41, '#f2f1e9')
  bar(34, 648, 4, 41, orange)
  text(48, 672, `Позиций в счёте     ${matched.length} из ${order.count}`, 11, true)
  text(549, 674, `Итого    ${amount(totalKopecks)} руб.`, 16, true, true)
  const last = pending[0]
  const note = last
    ? `${last.clientName} (${last.quantity} ${last.unit}) ещё в подборе и в сумму не включён.`
    : `Включены все позиции заявки. Этот счёт заменяет счёт №${source.invoice.number}.`
  text(34, 717, note, 10, true)
  text(
    34,
    736,
    'Сроки отгрузки указаны в заявке. НДС отдельно не начисляется.',
    10,
    false,
    false,
    muted,
  )
  bar(34, 781, 527, 0.7, '#bdbeb7')
  text(34, 802, 'Экземпляр для сверки. Не для оплаты.', 9, false, false, muted)
  text(561, 802, '1 / 1', 9, false, true, muted)
  return { file: pdf.output('blob'), elements }
}
