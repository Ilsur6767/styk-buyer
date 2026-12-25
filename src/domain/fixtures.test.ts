import { describe, expect, it } from 'vitest'
import extra from '../data/completion.json'
import data from '../data/order.json'
import { progressFor } from './progress'
import { createOrders, scenarios } from './scenarios'

describe('Проверка данных перед сборкой', () => {
  it('проверяет суммы, строки и соответствие дополнительного товара', () => {
    expect(() => createOrders({ ...data, totalKopecks: 0 })).toThrow()
    expect(() => createOrders(data, { ...extra, id: 2 })).toThrow()
    expect(() => createOrders(data, { ...extra, filename: data.invoice.filename })).toThrow()
    expect(() =>
      createOrders({ ...data, items: data.items.map((row) => ({ ...row, id: 1 })) }),
    ).toThrow()
  })

  it.each([
    { unitPriceKopecks: -1 },
    { unitPriceKopecks: 1.2 },
    { supplierSku: '' },
    { supplierName: ' ' },
  ])('одинаково проверяет оба предложения с ошибкой %j', (bad) => {
    const items = data.items.map((row) => (row.supplierName !== null ? { ...row, ...bad } : row))
    expect(() => createOrders({ ...data, items })).toThrow(/предложение/)
    expect(() => createOrders(data, { ...extra, ...bad })).toThrow(/предложение/)
  })
})

describe('Этапы заявки', () => {
  it('показывает один текущий этап независимо от оплаты', () => {
    for (const order of Object.values(createOrders())) {
      const steps = progressFor(order.stage)
      expect(steps.filter((s) => s.current).map((s) => s.title)).toEqual([scenarios[order.stage]])
      expect(steps.filter((s) => s.state === 'Далее').every((s) => !s.complete)).toBe(true)
    }
  })
  it('ранее пройденные этапы описывают результат, будущие — следующий шаг', () => {
    expect(progressFor('received').map((s) => s.title)).toEqual([
      'Заявка получена',
      'Начнём подбор',
      'Подготовим первое предложение',
      'Подготовим полное предложение',
    ])
    expect(progressFor('partial')[1]).toMatchObject({
      title: 'Первые товары найдены',
      complete: true,
    })
    expect(progressFor('ready').every((s) => s.complete)).toBe(true)
  })
})
