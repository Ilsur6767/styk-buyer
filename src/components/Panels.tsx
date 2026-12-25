import { Check, ChevronRight } from 'lucide-react'
import { type Orders, type Scenario, scenarios } from '../domain/scenarios'
import { Dialog } from './Dialog'
import styles from './Dialog.module.css'

interface PickerProps {
  orders: Orders
  current: Scenario
  onSelect: (scenario: Scenario) => void
  onClose: () => void
}
export function OrderHistory({ orders, current, onSelect, onClose }: PickerProps) {
  return (
    <Dialog title="История заявки" onClose={onClose}>
      <p>Выберите событие, чтобы посмотреть состав заявки и счёт на этом этапе.</p>
      <div className={styles.options}>
        {(Object.keys(scenarios) as Scenario[]).map((id, index) => {
          const { matched, count, invoice } = orders[id]
          const payment = !invoice
            ? 'Счёт не выставлен'
            : invoice.payment === 'paid'
              ? 'Оплачен'
              : 'Не оплачен'
          return (
            <button
              type="button"
              key={id}
              aria-pressed={id === current}
              onClick={() => onSelect(id)}
            >
              <span className={styles.num}>0{index + 1}</span>
              <span>
                {scenarios[id]}
                <small>
                  {matched.length} из {count} · {payment}
                </small>
              </span>
              {id === current ? <Check size={18} /> : <ChevronRight size={17} />}
            </button>
          )
        })}
      </div>
    </Dialog>
  )
}
