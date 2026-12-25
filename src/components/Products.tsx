import { ChevronRight, Clock3, Package, Search, Truck, X } from 'lucide-react'
import { type Ref, useEffect, useRef, useState } from 'react'
import { money, shortEta } from '../domain/format'
import { type Filter, filterLines, type Line, lineTotal } from '../domain/order'
import type { Order } from '../domain/scenarios'
import { Dialog, Field } from './Dialog'
import s from './Products.module.css'

const images: Record<number, string> = {
  1: 'long',
  2: 'short',
  3: 'bend',
  4: 'elbow',
  5: 'tee',
  6: 'coupling',
  7: 'plug',
  8: 'wide',
  9: 'valve',
  10: 'tee',
}
function ProductImage({ line, large = false }: { line: Line; large?: boolean }) {
  const [unavailable, setUnavailable] = useState(false)
  const name = images[line.id]
  const className = large ? s.large : s.thumb
  if (!name || unavailable) return <Package className={className} aria-hidden="true" />
  return (
    <img
      src={`/products/${name}.webp`}
      alt=""
      className={className}
      data-status={line.status}
      onError={() => setUnavailable(true)}
    />
  )
}

function ProductDialog({ line, onClose }: { line: Line; onClose: () => void }) {
  return (
    <Dialog title={`Позиция ${line.id}`} onClose={onClose}>
      <ProductImage line={line} large />
      <dl>
        <Field label="Ваша заявка" value={line.clientName} />
        <Field label="Количество" value={`${line.quantity} ${line.unit}`} />
        {line.status === 'matched' && (
          <>
            <Field label="Предложение поставщика" value={line.supplierName} />
            <Field label="Артикул" value={line.supplierSku} />
            <Field label="Цена за единицу" value={money(line.unitPriceKopecks)} />
            <Field label="Сумма" value={money(lineTotal(line))} />
            <Field label="Отгрузка" value={line.shippingEta ?? 'Срок уточняется'} />
          </>
        )}
      </dl>
      {line.status === 'pending' && (
        <p>Предложение ещё не готово. Позиция не включена в сумму и счёт.</p>
      )}
    </Dialog>
  )
}

function ProductRow({ line, onSelect }: { line: Line; onSelect: () => void }) {
  const found = line.status === 'matched'
  return (
    <tr data-status={line.status}>
      <th scope="row">
        <button type="button" className={s.product} aria-haspopup="dialog" onClick={onSelect}>
          <span className={s.number}>{String(line.id).padStart(2, '0')}</span>
          <ProductImage line={line} />
          <span className={s.names}>
            <strong>{found ? line.supplierName : line.clientName}</strong>
            <small>{found ? `В заявке · ${line.clientName}` : 'Ожидает подбора'}</small>
          </span>
          <ChevronRight className={s.arrow} size={16} />
        </button>
      </th>
      <td data-label="Количество">
        {line.quantity} {line.unit}
      </td>
      <td data-label="Цена">{found ? money(line.unitPriceKopecks) : 'Уточняется'}</td>
      <td data-label="Сумма">{found ? money(lineTotal(line)) : 'Не учтено'}</td>
      <td>
        <span className={s.eta}>
          {found ? <Truck size={16} /> : <Clock3 size={16} />}
          {found ? shortEta(line.shippingEta) : 'В подборе'}
          {found && line.shippingEta && <span>после оплаты</span>}
        </span>
      </td>
    </tr>
  )
}

interface Props {
  headingRef: Ref<HTMLHeadingElement>
  order: Order
  filter: Filter
  onFilter: (filter: Filter) => void
  search: string
  onSearch: (query: string) => void
}
export function Products({ order, filter, onFilter, search, onSearch, headingRef }: Props) {
  const [selected, setSelected] = useState<Line | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const allRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (searchOpen) searchRef.current?.focus()
  }, [searchOpen])
  const shown = filterLines(order.lines, filter, search)
  const options = [
    ['all', 'Все', order.count],
    ['matched', 'Подобраны', order.matched.length],
    ['pending', 'В подборе', order.pending.length],
  ] as const
  function reset() {
    onSearch('')
    onFilter('all')
    // The empty-state button disappears on reset. Keep keyboard navigation in the list.
    const target = searchRef.current ?? allRef.current
    target?.focus()
  }
  return (
    <section className={s.products} aria-labelledby="products">
      <div className={s.toolbar}>
        <h2 id="products" ref={headingRef} tabIndex={-1}>
          Спецификация
        </h2>
        <div className={s.filters}>
          {options.map(([id, text, count]) => (
            <button
              type="button"
              key={id}
              ref={id === 'all' ? allRef : undefined}
              aria-pressed={id === filter}
              onClick={() => onFilter(id)}
            >
              {text} <span>{count}</span>
            </button>
          ))}
        </div>
        <button
          className={s.toggle}
          aria-label="Поиск по товарам"
          aria-expanded={searchOpen}
          type="button"
          onClick={() => {
            setSearchOpen(!searchOpen)
            onSearch('')
          }}
        >
          {searchOpen ? <X size={20} /> : <Search size={19} />}
        </button>
      </div>
      {searchOpen && (
        <input
          className={s.search}
          type="search"
          aria-label="Название или артикул"
          placeholder="Название или артикул"
          value={search}
          onChange={(event) => onSearch(event.currentTarget.value)}
          ref={searchRef}
        />
      )}
      <table className={s.table} aria-label="Товары заявки">
        <thead>
          <tr>
            <th scope="col">Товар поставщика / Ваша заявка</th>
            <th scope="col">Кол-во</th>
            <th scope="col">Цена за ед.</th>
            <th scope="col">Сумма</th>
            <th scope="col">Отгрузка после оплаты</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((line) => (
            <ProductRow key={line.id} line={line} onSelect={() => setSelected(line)} />
          ))}
        </tbody>
      </table>
      {shown.length === 0 && (
        <div className={s.empty}>
          <p>
            {search.trim()
              ? 'По этому запросу ничего не найдено.'
              : filter === 'matched'
                ? 'Подобранных товаров пока нет.'
                : 'Все товары подобраны.'}
          </p>
          <button type="button" className={s.reset} onClick={reset}>
            Сбросить фильтры
          </button>
        </div>
      )}
      {selected && <ProductDialog line={selected} onClose={() => setSelected(null)} />}
    </section>
  )
}
