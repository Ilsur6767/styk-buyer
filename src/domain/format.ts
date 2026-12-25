const rubles = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })
export const money = (kopecks: number) => `${rubles.format(kopecks / 100)}\u00a0₽`

export function shortEta(eta: string | null) {
  return (
    eta
      ?.replace(/(\d)-(\d)/, '$1–$2')
      .replace('рабочих', 'раб.')
      .replace(' после оплаты', '') ?? 'Уточняется'
  )
}

export function positions(n: number) {
  const last = n % 10
  if (n % 100 >= 11 && n % 100 <= 14) return 'позиций'
  if (last === 1) return 'позицию'
  return last >= 2 && last <= 4 ? 'позиции' : 'позиций'
}
