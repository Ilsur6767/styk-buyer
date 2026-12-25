import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { createOrders } from './domain/scenarios'
import './base.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing application root')
const app = createRoot(root)
try {
  const orders = createOrders()
  app.render(
    <StrictMode>
      <App orders={orders} />
    </StrictMode>,
  )
} catch (error) {
  console.error(error)
  app.render(
    <main className="load-error" role="alert">
      <img src="/mark.svg" alt="СТЫК" width="38" height="38" />
      <h1>Не удалось проверить заявку</h1>
      <p>
        Данные заявки и счёта требуют проверки. Обновите страницу. Если ошибка повторится, свяжитесь
        с менеджером.
      </p>
      <button type="button" onClick={() => window.location.reload()}>
        Обновить страницу
      </button>
    </main>,
  )
}
