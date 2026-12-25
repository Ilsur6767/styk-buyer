import { CheckCircle2, Download, ExternalLink, Eye, FileClock } from 'lucide-react'
import { useState } from 'react'
import type { Buyer } from '../domain/buyer'
import { money, positions } from '../domain/format'
import type { Order } from '../domain/scenarios'
import { InvoicePreview } from '../invoice/InvoicePreview'
import { useInvoice } from '../invoice/useInvoice'
import { Dialog } from './Dialog'
import s from './Invoice.module.css'

export function InvoiceCard({ order, buyer }: { order: Order; buyer: Buyer }) {
  const [preview, setPreview] = useState(false)
  const { document, retry } = useInvoice(order, buyer)
  const { invoice, matched, totalKopecks, stage } = order
  if (!invoice) {
    return (
      <section className={s.ticket} aria-label="Счёт">
        <div className={s.label}>
          <span>Счёт</span>
          <span>Не выставлен</span>
        </div>
        <strong className={s.amount}>{matched.length ? money(totalKopecks) : 'Ждём цены'}</strong>
        <p>
          {matched.length
            ? `До выставления счёта сумма за ${matched.length} ${positions(matched.length)} предварительная.`
            : 'Сумма появится, когда поставщики подтвердят цены.'}
        </p>
        <div className={s.bottom}>
          <FileClock size={20} />
          PDF появится после выставления счёта
        </div>
      </section>
    )
  }

  const paid = invoice.payment === 'paid'
  const download = document?.status === 'ready' && (
    <a href={document.url} download={invoice.filename} className={s.download}>
      <Download size={18} />
      Скачать счёт <small>PDF</small>
    </a>
  )
  const note =
    stage === 'partial'
      ? `Счёт за ${matched.length} из ${order.count} позиций. Когда подберём тройник, заменим счёт. Сумма может измениться.`
      : paid
        ? 'Оплату получили. Готовим товары к отгрузке.'
        : 'Включены все позиции. Этот счёт заменяет предыдущий.'
  return (
    <section aria-label="Счёт" className={s.ticket}>
      <div className={s.label}>
        <span>Счёт №{invoice.number}</span>
        <span data-paid={paid}>
          {paid && <CheckCircle2 size={15} />}
          {paid ? 'Оплачен' : 'Не оплачен'}
        </span>
      </div>
      <strong className={s.amount}>{money(totalKopecks)}</strong>
      <p>{note}</p>
      <div className={s.bottom} aria-live="polite">
        {!document ? (
          <span className={s.loading}>Готовим PDF…</span>
        ) : document.status === 'error' ? (
          <>
            <span>Не удалось создать счёт</span>
            <button className={s.retry} type="button" onClick={retry}>
              Повторить
            </button>
          </>
        ) : (
          <>
            {download}
            <button
              type="button"
              className={s.view}
              onClick={() => setPreview(true)}
              aria-label="Посмотреть счёт"
            >
              <Eye size={20} />
            </button>
          </>
        )}
      </div>
      {preview && document?.status === 'ready' && (
        <Dialog title={`Счёт №${invoice.number}`} onClose={() => setPreview(false)} wide>
          <a
            className={s.preview}
            href={document.url}
            target="_blank"
            rel="noreferrer"
            aria-label="Открыть PDF крупнее в новой вкладке"
          >
            <InvoicePreview
              elements={document.elements}
              label={`Счёт на ${money(totalKopecks)} · ${buyer.name}`}
            />
            <span className={s.openPdf}>
              Открыть PDF крупнее <ExternalLink size={16} />
            </span>
          </a>
          {download}
        </Dialog>
      )}
    </section>
  )
}
