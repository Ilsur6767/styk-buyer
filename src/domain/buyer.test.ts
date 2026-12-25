import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { makeInvoice } from '../invoice/document'
import { initialBuyer, normalizeBuyer, parseBuyer, validateBuyer } from './buyer'
import { createOrders } from './scenarios'

const example = {
  name: 'ООО «Маяк»',
  inn: '0123456789',
  kpp: '012301001',
  address: 'Казань, ул. Садовая, д. 2',
  email: 'orders@example.com',
  phone: '+7 (000) 000-00-00',
  contact: 'Ирина Соколова',
}
describe('Профиль покупателя', () => {
  it('нормализует пробелы, сохраняет нули слева и не меняет исходный профиль', () => {
    const saved = parseBuyer(JSON.stringify({ ...example, name: ' ООО   «Маяк»  ' }))
    expect(saved).toEqual(example)
    expect(initialBuyer.name).toBe('ООО Учебный покупатель')
    expect(initialBuyer.address).toBe('Учебный адрес, дом 0')
  })
  it('не использует повреждённые или неполные записи', () => {
    for (const raw of ['{', 'null', '{}', JSON.stringify({ ...example, inn: '123' })])
      expect(parseBuyer(raw)).toEqual(initialBuyer)
  })
  it('проверяет формат реквизитов и необязательные поля', () => {
    const empty = normalizeBuyer({ ...example, name: '   ', email: 'x', kpp: '0', phone: 'номер' })
    expect(Object.keys(validateBuyer(empty)).sort()).toEqual(['email', 'kpp', 'name', 'phone'])
    expect(validateBuyer({ ...example, inn: '123456789012', kpp: '', phone: '' })).toEqual({})
  })
})

const fonts = {
  normal: readFileSync('public/fonts/roboto-regular.ttf').toString('base64'),
  bold: readFileSync('public/fonts/roboto-bold.ttf').toString('base64'),
}
const orders = createOrders()
describe('Счета с актуальными реквизитами', () => {
  it.each([
    ['partial', '131 786,00'],
    ['ready', '136 746,00'],
    ['paid', '136 746,00'],
  ] as const)('формирует %s по сохранённому профилю', (scenario, amount) => {
    const { elements, file } = makeInvoice(orders[scenario], example, fonts)
    const lines = elements
      .flatMap((element) => (element.kind === 'text' ? [element.value] : []))
      .join(' ')
    expect(file.type).toBe('application/pdf')
    expect(file.size).toBeGreaterThan(10000)
    for (const value of Object.values(example)) expect(lines).toContain(value)
    expect(lines).toContain(amount)
    expect(lines).not.toContain(initialBuyer.email)
  })
  it('не выпускает счёт до выставления', () => {
    expect(() => makeInvoice(orders.matching, example, fonts)).toThrow('Счёт ещё не выставлен')
  })
  it('переносит длинные реквизиты до начала таблицы', () => {
    const buyer = {
      ...example,
      name: 'Ш'.repeat(120),
      address: 'Ш'.repeat(180),
      contact: 'Ш'.repeat(80),
      email: `${'w'.repeat(86)}@example.com`,
    }
    const { elements } = makeInvoice(orders.ready, buyer, fonts)
    const header = elements.find((el) => el.kind === 'text' && el.value === 'Товар поставщика')
    const phone = elements.find((el) => el.kind === 'text' && el.value === example.phone)
    expect(header?.y).toBeGreaterThan(phone?.y ?? Infinity)
  })
})
