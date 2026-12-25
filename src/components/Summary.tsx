import { ArrowRight, Check, Copy, Info } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Buyer } from '../domain/buyer'
import { positions } from '../domain/format'
import type { Stage } from '../domain/order'
import { progressFor } from '../domain/progress'
import { type Order, orderNumber, scenarios } from '../domain/scenarios'
import { Dialog } from './Dialog'
import { InvoiceCard } from './Invoice'
import s from './Summary.module.css'

function CopyNumber() {
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 2200)
    return () => clearTimeout(timer)
  }, [message])
  return (
    <>
      <button
        className={s.copy}
        type="button"
        aria-label="Скопировать номер заявки"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(orderNumber)
            setMessage('Номер скопирован')
          } catch {
            setMessage(`Номер для копирования · ${orderNumber}`)
          }
        }}
      >
        <Copy size={17} />
      </button>
      <span role="status" className={s.toast}>
        {message}
      </span>
    </>
  )
}

function NextStep({ order, onPending }: { order: Order; onPending: () => void }) {
  const [last] = order.pending
  if (order.stage === 'received')
    return (
      <>
        <p>Проверяем список товаров</p>
        <strong>От вас пока ничего не требуется</strong>
      </>
    )
  if (!last)
    return order.invoice?.payment === 'paid' ? (
      <>
        <p>Дальше — отгрузка</p>
        <strong>Ждите уведомления об отправке</strong>
      </>
    ) : (
      <>
        <p>Ваш следующий шаг</p>
        <strong>Сверьте товары и скачайте счёт</strong>
      </>
    )
  const remaining = order.pending.length
  return (
    <>
      <p>Пока ничего делать не нужно</p>
      <button className={s.pending} type="button" onClick={onPending}>
        {remaining === 1
          ? `${last.clientName} · ${last.quantity} ${last.unit}`
          : `Показать ${remaining} ${positions(remaining)} в подборе`}
        <ArrowRight size={16} />
      </button>
    </>
  )
}

interface SummaryProps {
  buyer: Buyer
  order: Order
  onPending: () => void
  onStage: (stage: Stage) => void
}
export function Summary({ buyer, order, onPending, onStage }: SummaryProps) {
  const [showSteps, setShowSteps] = useState(false)
  const steps = progressFor(order.stage)
  return (
    <>
      <div key={order.stage} className={s.summary}>
        <section className={s.drawing}>
          <div className={s.blueprint} aria-hidden="true">
            <img src="/products/tee.webp" alt="" />
            <span>DN 110</span>
            <span>DN 160</span>
            <span>45°</span>
          </div>
          <div className={s.content}>
            <div className={s.tag}>{scenarios[order.stage]}</div>
            <h1>
              Заявка №{orderNumber}
              <CopyNumber />
            </h1>
            <div className={s.ratio}>
              Подобрано {order.matched.length} из {order.count}
              <div className={s.meter} aria-hidden="true">
                {order.lines.map((line) => (
                  <i key={line.id} data-filled={line.status === 'matched'} />
                ))}
              </div>
            </div>
            <div className={s.next}>
              <NextStep order={order} onPending={onPending} />
            </div>
          </div>
        </section>
        <InvoiceCard order={order} buyer={buyer} />
      </div>
      <div className={s.progress}>
        <ol aria-label="Ход обработки">
          {steps.map(({ id, label, complete, current, title }, i) => (
            <li key={id} data-done={complete}>
              <button
                type="button"
                className={s.stage}
                aria-current={current ? 'step' : undefined}
                title={title}
                onClick={() => onStage(id)}
              >
                <span aria-hidden="true">
                  {complete ? <Check size={15} /> : current ? <i /> : i + 1}
                </span>
                {label}
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          className={s.details}
          aria-label="Этапы заявки"
          aria-haspopup="dialog"
          onClick={() => setShowSteps(true)}
        >
          <span className={s.stepLabel}>
            Этапы заявки <ArrowRight size={16} />
          </span>
          <Info className={s.stepIcon} size={19} />
        </button>
      </div>
      {showSteps && (
        <Dialog title="Этапы заявки" onClose={() => setShowSteps(false)}>
          <ol className={s.steps}>
            {steps.map(({ id, title, description, current, state }) => (
              <li key={id} aria-current={current ? 'step' : undefined}>
                <strong>{title}</strong>
                <small>{state}</small>
                <p>{description}</p>
              </li>
            ))}
          </ol>
          <p>Оплата учитывается отдельно и не меняет этап подбора.</p>
        </Dialog>
      )}
    </>
  )
}
