import { describe, expect, it } from 'vitest'
import source from '../data/order.json'
import { money, shortEta } from './format'
import { filterLines, lineTotal, summarize } from './order'
import { createOrders } from './scenarios'

const orders = createOrders()

describe('Заявка №853933', () => {
  it.each([
    ['received', 0, 0, null],
    ['matching', 4, 5473400, null],
    ['partial', 9, 13178600, 'unpaid'],
    ['ready', 10, 13674600, 'unpaid'],
    ['paid', 10, 13674600, 'paid'],
  ] as const)('%s · количество, сумма и платёж', (id, count, total, payment) => {
    const order = orders[id]
    expect(order.matched).toHaveLength(count)
    expect(order.pending).toHaveLength(10 - count)
    expect(order.totalKopecks).toBe(total)
    expect(order.invoice?.payment ?? null).toBe(payment)
    for (const line of order.pending) {
      expect(line).not.toHaveProperty('unitPriceKopecks')
      expect(line).not.toHaveProperty('supplierName')
    }
  })
  it('сохраняет все строки исходного JSON и их суммы', () => {
    const order = orders.partial
    expect(order.invoice?.filename).toBe(source.invoice.filename)
    expect(order.totalKopecks).toBe(source.totalKopecks)
    for (const line of order.lines) {
      const row = source.items.find((i) => i.id === line.id)
      expect(row).toMatchObject(line)
      if (line.status === 'matched') expect(lineTotal(line)).toBe(row?.lineTotalKopecks)
    }
  })
  it('завершение подбора и оплата независимы', () => {
    const { ready, paid } = orders
    expect(paid.stage).toBe(ready.stage)
    expect(paid.lines).toEqual(ready.lines)
    expect(paid.invoice).toEqual({ ...ready.invoice, payment: 'paid' })
    expect(orders.partial.pending.map((line) => line.id)).toEqual([10])
  })
  it('считает в копейках без округления до рублей', () => {
    const first = orders.partial.matched[0]
    if (!first) throw new Error('Нет исходных данных')
    expect(summarize([{ ...first, quantity: 3, unitPriceKopecks: 101 }]).totalKopecks).toBe(303)
    expect(money(303)).toBe('3,03\u00a0₽')
  })
  it('не придумывает срок отгрузки при отсутствии данных', () => {
    expect(shortEta(null)).toBe('Уточняется')
    expect(shortEta('5-7 рабочих дней после оплаты')).toBe('5–7 раб. дней')
  })
  it('ищет по двум названиям и артикулу внутри фильтра', () => {
    const { lines } = orders.partial
    expect(filterLines(lines, 'matched', '  sinikon  ')).toHaveLength(1)
    expect(filterLines(lines, 'pending', '160/110')).toHaveLength(1)
    expect(filterLines(lines, 'pending', 'STK-003')).toHaveLength(0)
    expect(filterLines(lines, 'all', 'stk-003')[0]?.id).toBe(3)
    expect(summarize(lines).totalKopecks).toBe(source.totalKopecks)
  })
})
