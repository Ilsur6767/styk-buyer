import source from '../data/order.json'

export const initialBuyer = source.payer
export type Buyer = typeof initialBuyer
export type BuyerField = keyof Buyer
export const limits = {
  name: 120,
  inn: 12,
  kpp: 9,
  address: 180,
  email: 100,
  contact: 80,
  phone: 24,
} satisfies Record<BuyerField, number>
const keys = Object.keys(limits) as BuyerField[]

export function normalizeBuyer(draft: Buyer): Buyer {
  const clean = { ...draft }
  for (const key of keys) clean[key] = draft[key].trim().replace(/\s+/gu, ' ')
  return clean
}

export function validateBuyer(buyer: Buyer) {
  const errors: Partial<Record<BuyerField, string>> = {}
  if (!buyer.name) errors.name = 'Укажите название организации.'
  if (!/^(?:\d{10}|\d{12})$/.test(buyer.inn)) errors.inn = 'Введите 10 или 12 цифр.'
  if ((buyer.inn.length !== 12 || buyer.kpp) && !/^\d{4}[0-9A-Z]{2}\d{3}$/.test(buyer.kpp))
    errors.kpp = 'Проверьте КПП. В нём 9 знаков.'
  if (!buyer.address) errors.address = 'Укажите адрес организации.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyer.email))
    errors.email = 'Проверьте адрес электронной почты.'
  if (
    buyer.phone &&
    (!/^\+?[\d ()-]+$/.test(buyer.phone) || !/^\d{7,15}$/.test(buyer.phone.replace(/\D/g, '')))
  )
    errors.phone = 'Введите от 7 до 15 цифр.'
  for (const key of keys) {
    if (buyer[key].length > limits[key]) errors[key] = `Максимум ${limits[key]} знаков.`
  }
  return errors
}

// Ignore stale or malformed local data instead of breaking the order screen.
export function parseBuyer(raw: string | null): Buyer {
  if (!raw) return initialBuyer
  try {
    const value = JSON.parse(raw)
    const result = { ...initialBuyer }
    for (const key of keys) {
      if (typeof value?.[key] !== 'string') return initialBuyer
      result[key] = value[key]
    }
    const buyer = normalizeBuyer(result)
    return Object.keys(validateBuyer(buyer)).length ? initialBuyer : buyer
  } catch {
    return initialBuyer
  }
}
