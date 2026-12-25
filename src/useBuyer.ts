import { useEffect, useState } from 'react'
import { type Buyer, initialBuyer, parseBuyer } from './domain/buyer'

const storageKey = 'styk.buyer.v1'
function read() {
  try {
    return parseBuyer(localStorage.getItem(storageKey))
  } catch {
    return initialBuyer
  }
}

export function useBuyer() {
  const [buyer, setBuyer] = useState(read)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) setBuyer(read())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => setNotice(''), 4000)
    return () => clearTimeout(id)
  }, [notice])

  function save(next: Buyer) {
    setBuyer(next)
    try {
      const data = JSON.stringify(next)
      if (data === JSON.stringify(initialBuyer)) localStorage.removeItem(storageKey)
      else localStorage.setItem(storageKey, data)
      setNotice('Реквизиты сохранены')
    } catch {
      setNotice('Хранилище браузера недоступно. Изменения действуют до перезагрузки страницы.')
    }
  }
  return { buyer, save, notice }
}
