import completion from '../data/completion.json'
import source from '../data/order.json'
import {
  type Line,
  lineTotal,
  type Matched,
  type Pending,
  type Processing,
  type RequestLine,
  summarize,
} from './order'

export const scenarios = {
  received: 'Заявка получена',
  matching: 'Подбираем товары',
  partial: 'Часть предложения готова',
  ready: 'Предложение готово',
  paid: 'Оплата получена',
}
export type Scenario = keyof typeof scenarios
export const orderNumber = source.number

type SourceLine = (typeof source.items)[number]

function pendingLine({ id, clientName, quantity, unit }: RequestLine): Pending {
  return { id, clientName, quantity, unit, status: 'pending' }
}

// Both supplier offers and the final offer go through the same checks.
function match(request: Pending, offer: SourceLine | typeof completion): Matched {
  const { supplierName, supplierSku, unitPriceKopecks, shippingEta } = offer
  if (
    !supplierName?.trim() ||
    !supplierSku?.trim() ||
    unitPriceKopecks === null ||
    !Number.isSafeInteger(unitPriceKopecks) ||
    unitPriceKopecks <= 0 ||
    (shippingEta !== null && !shippingEta.trim())
  ) {
    throw new Error(`Некорректное предложение для позиции ${request.id}`)
  }
  const line: Matched = {
    ...request,
    status: 'matched',
    supplierName,
    supplierSku,
    unitPriceKopecks,
    shippingEta,
  }
  if (
    !Number.isSafeInteger(lineTotal(line)) ||
    ('lineTotalKopecks' in offer && lineTotal(line) !== offer.lineTotalKopecks)
  ) {
    throw new Error(`Ошибочная сумма позиции ${line.id}`)
  }
  return line
}

function parseLine(row: SourceLine): Line {
  if (
    !Number.isSafeInteger(row.id) ||
    row.id <= 0 ||
    !row.clientName.trim() ||
    !row.unit.trim() ||
    !Number.isSafeInteger(row.quantity) ||
    row.quantity <= 0
  )
    throw new Error('Некорректная строка заявки')
  const request = pendingLine(row)
  if (row.status === 'matched') return match(request, row)
  if (
    row.status === 'pending' &&
    row.unitPriceKopecks === null &&
    row.lineTotalKopecks === null &&
    row.supplierName === null &&
    row.supplierSku === null &&
    row.shippingEta === null
  )
    return request
  throw new Error(`Проверьте статус позиции ${row.id}`)
}

function snapshot(lines: readonly Line[], processing: Processing) {
  return { ...processing, lines, ...summarize(lines) }
}
export type Order = ReturnType<typeof snapshot>
export type Orders = Record<Scenario, Order>

// Prepare all five snapshots once. Changing a filter never changes the invoice.
export function createOrders(data = source, extra = completion): Orders {
  const original = data.items.map(parseLine)
  const { count, matched, pending, totalKopecks } = summarize(original)
  if (
    new Set(original.map((line) => line.id)).size !== count ||
    count !== data.totalCount ||
    matched.length !== data.processedCount ||
    totalKopecks !== data.totalKopecks ||
    data.currency !== 'RUB' ||
    data.paymentStatus !== 'unpaid' ||
    !data.number.trim() ||
    !data.invoice.number.trim() ||
    data.invoice.isPayable !== false ||
    ![data.payer.name, data.payer.inn, data.payer.kpp, data.payer.address, data.payer.email].every(
      (value) => value.trim(),
    )
  ) {
    throw new Error('Проверьте соответствие заявки счёту')
  }
  if (
    pending.length !== 1 ||
    pending[0]?.id !== extra.id ||
    !extra.invoiceNumber.trim() ||
    extra.invoiceNumber === data.invoice.number ||
    extra.filename === data.invoice.filename ||
    ![extra.filename, data.invoice.filename].every((name) => /^[\w-]+\.pdf$/.test(name))
  ) {
    throw new Error('Проверьте дополнительную позицию и версии документов')
  }
  const full = original.map((line) => (line.status === 'matched' ? line : match(line, extra)))
  const finalInvoice = { number: extra.invoiceNumber, filename: extra.filename }
  return {
    received: snapshot(original.map(pendingLine), { stage: 'received', invoice: null }),
    matching: snapshot(
      original.map((line, index) => (index < 4 ? line : pendingLine(line))),
      { stage: 'matching', invoice: null },
    ),
    partial: snapshot(original, {
      stage: 'partial',
      invoice: { number: data.invoice.number, filename: data.invoice.filename, payment: 'unpaid' },
    }),
    ready: snapshot(full, { stage: 'ready', invoice: { ...finalInvoice, payment: 'unpaid' } }),
    paid: snapshot(full, { stage: 'ready', invoice: { ...finalInvoice, payment: 'paid' } }),
  }
}
