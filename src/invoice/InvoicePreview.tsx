import type { Element } from './document'

export function InvoicePreview({ elements, label }: { elements: Element[]; label: string }) {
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
