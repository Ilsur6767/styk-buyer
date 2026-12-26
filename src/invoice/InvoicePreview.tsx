import { Maximize, Minus, Plus } from 'lucide-react'
import { useId, useState } from 'react'
import type { Element } from './document'
import s from './InvoicePreview.module.css'

interface Props {
  elements: Element[]
  label: string
}

// Keep zoom local to this dialog. Only the download link uses the PDF blob.
export function InvoicePreview({ elements, label }: Props) {
  const [zoom, setZoom] = useState(100)
  const id = useId()
  return (
    <>
      <div className={s.controls}>
        <button
          type="button"
          aria-controls={id}
          aria-label="Уменьшить счёт"
          title="Уменьшить"
          disabled={zoom === 100}
          onClick={() => setZoom(zoom - 50)}
        >
          <Minus size={18} />
        </button>
        <output aria-label="Масштаб">{zoom}%</output>
        <button
          type="button"
          aria-controls={id}
          aria-label="Увеличить счёт"
          title="Увеличить"
          disabled={zoom === 400}
          onClick={() => setZoom(zoom + 50)}
        >
          <Plus size={18} />
        </button>
        <button
          type="button"
          className={s.fit}
          aria-controls={id}
          onClick={() => setZoom(100)}
          disabled={zoom === 100}
        >
          <Maximize size={15} />
          Весь лист
        </button>
      </div>
      <section
        className={s.viewport}
        id={id}
        aria-label="Лист счёта"
        tabIndex={zoom > 100 ? 0 : -1}
      >
        <div
          className={s.sheet}
          style={{ width: `min(${zoom}cqw, ${(zoom * 595.28) / 841.89}cqh)` }}
        >
          <Sheet elements={elements} label={label} />
        </div>
      </section>
    </>
  )
}

function Sheet({ elements, label }: Props) {
  return (
    <svg
      viewBox="0 0 595.28 841.89"
      role="img"
      aria-label={label}
      fontFamily="InvoiceRoboto, sans-serif"
    >
      <title>{label}</title>
      <rect width="100%" height="100%" fill="white" />
      {elements.map((item) =>
        item.kind === 'rect' ? (
          <rect
            key={`rect-${item.x}-${item.y}-${item.width}`}
            x={item.x}
            y={item.y}
            width={item.width}
            height={item.height}
            fill={item.color}
          />
        ) : (
          <text
            key={`text-${item.x}-${item.y}`}
            x={item.x}
            y={item.y}
            fill={item.color}
            textAnchor={item.right ? 'end' : 'start'}
            fontSize={item.size}
            fontWeight={item.bold ? 700 : 400}
          >
            {item.value}
          </text>
        ),
      )}
    </svg>
  )
}
