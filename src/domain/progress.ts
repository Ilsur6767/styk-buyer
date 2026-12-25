import type { Stage } from './order'
import { scenarios } from './scenarios'

interface Caption {
  label: string
  title: string
  description: string
}

const stages: Stage[] = ['received', 'matching', 'partial', 'ready']

// A check mark describes a milestone. The remaining items can still be in progress.
function caption(id: Stage, phase: 'past' | 'current' | 'future'): Caption {
  const current = phase === 'current'
  const future = phase === 'future'
  switch (id) {
    case 'received':
      return {
        label: 'Получена',
        title: scenarios.received,
        description: current
          ? 'Зарегистрировали заявку и проверяем список товаров.'
          : 'Зарегистрировали заявку и проверили список товаров.',
      }
    case 'matching':
      if (future)
        return {
          label: 'Подбор',
          title: 'Начнём подбор',
          description: 'Сверим характеристики, наличие и цены у поставщиков.',
        }
      if (current)
        return {
          label: 'Подбираем',
          title: scenarios.matching,
          description:
            'Проверяем предложения поставщиков. До выставления счёта сумма предварительная.',
        }
      return {
        label: 'Первые товары',
        title: 'Первые товары найдены',
        description: 'Поставщики подтвердили наличие и цены первых товаров.',
      }
    case 'partial':
      if (future)
        return {
          label: 'Часть товаров',
          title: 'Подготовим первое предложение',
          description: 'Вы сможете скачать счёт за подобранные позиции, пока мы ищем остальные.',
        }
      return {
        label: 'Часть готова',
        title: scenarios.partial,
        description: current
          ? 'Счёт за подобранные товары доступен для скачивания. Продолжаем поиск последней позиции.'
          : 'Выставили первый счёт за часть товаров.',
      }
    case 'ready':
      if (future)
        return {
          label: 'Все товары',
          title: 'Подготовим полное предложение',
          description: 'Когда подберём все товары, выпустим итоговый счёт взамен первого.',
        }
      return {
        label: 'Всё готово',
        title: scenarios.ready,
        description: 'Подобрали все товары. Итоговый счёт заменяет предварительный.',
      }
  }
}

export function progressFor(stage: Stage) {
  const active = stages.indexOf(stage)
  return stages.map((id, index) => {
    const phase = index < active ? 'past' : index > active ? 'future' : 'current'
    return {
      id,
      ...caption(id, phase),
      current: phase === 'current',
      complete: phase === 'past' || stage === 'ready',
      state: phase === 'past' ? 'Пройдено' : phase === 'future' ? 'Далее' : 'Сейчас',
    }
  })
}
