import { Building2, ChevronDown, History } from 'lucide-react'
import { useRef, useState } from 'react'
import styles from './App.module.css'
import { BuyerForm } from './components/BuyerForm'
import { OrderHistory } from './components/Panels'
import { Products } from './components/Products'
import { Summary } from './components/Summary'
import { initialBuyer } from './domain/buyer'
import type { Filter } from './domain/order'
import { type Orders, orderNumber, type Scenario } from './domain/scenarios'
import { useBuyer } from './useBuyer'

export function App({ orders }: { orders: Orders }) {
  const { buyer, save, notice } = useBuyer()
  const [scenario, setScenario] = useState<Scenario>('partial')
  const [panel, setPanel] = useState<'buyer' | 'history' | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [search, setSearch] = useState('')
  const order = orders[scenario]

  function showPending() {
    setSearch('')
    setFilter('pending')
    headingRef.current?.focus({ preventScroll: true })
    headingRef.current?.scrollIntoView()
  }

  // Both entry points select a snapshot, preserving focus on the timeline.
  function select(next: Scenario) {
    if (next !== scenario) {
      setSearch('')
      setFilter('all')
      setScenario(next)
    }
    close()
  }
  function close() {
    setPanel(null)
  }
  return (
    <>
      <header className={styles.header}>
        <div className={styles.bar}>
          <div className={styles.brand}>
            <img src="/mark.svg" width="36" height="36" alt="" />
            СТЫК
          </div>
          <span className={styles.caption}>Личный кабинет покупателя</span>
          <button
            type="button"
            className={styles.history}
            aria-haspopup="dialog"
            aria-label="История заявки"
            onClick={() => setPanel('history')}
          >
            <History size={16} />
            <span>
              История<span className={styles.long}> заявки</span>
            </span>
          </button>
          <button
            type="button"
            aria-label={`Реквизиты покупателя, ${buyer.name}`}
            aria-haspopup="dialog"
            className={styles.account}
            onClick={() => setPanel('buyer')}
          >
            <Building2 size={18} />
            <span className={styles.long} title={buyer.name}>
              {buyer.name === initialBuyer.name ? 'Покупатель' : buyer.name}
            </span>
            <span className={styles.short}>Реквизиты</span>
            <ChevronDown size={16} />
          </button>
        </div>
      </header>
      <main className={styles.page}>
        <Summary buyer={buyer} order={order} onPending={showPending} onStage={select} />
        <Products
          key={scenario}
          headingRef={headingRef}
          order={order}
          filter={filter}
          onFilter={setFilter}
          search={search}
          onSearch={setSearch}
        />
      </main>
      <footer className={styles.footer}>
        <button type="button" onClick={() => setPanel('buyer')}>
          <Building2 size={17} />
          <span>{buyer.name}</span>
        </button>
        <span>СТЫК · Заявка №{orderNumber}</span>
      </footer>
      <div role="status" className={styles.notice}>
        {notice}
      </div>
      {panel === 'buyer' && (
        <BuyerForm
          buyer={buyer}
          onClose={close}
          onSave={(value) => {
            save(value)
            close()
          }}
        />
      )}
      {panel === 'history' && (
        <OrderHistory orders={orders} current={scenario} onClose={close} onSelect={select} />
      )}
    </>
  )
}
