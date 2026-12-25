import { Check, RotateCcw } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import {
  type Buyer,
  type BuyerField,
  initialBuyer,
  limits,
  normalizeBuyer,
  validateBuyer,
} from '../domain/buyer'
import s from './BuyerForm.module.css'
import { Dialog } from './Dialog'

interface Props {
  buyer: Buyer
  onSave: (buyer: Buyer) => void
  onClose: () => void
}

export function BuyerForm({ buyer, onSave, onClose }: Props) {
  const [draft, setDraft] = useState(buyer)
  const [submitted, setSubmitted] = useState(false)
  const clean = normalizeBuyer(draft)
  const errors = validateBuyer(clean)
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitted(true)
    const firstError = Object.keys(errors)[0]
    if (firstError) {
      const input = e.currentTarget.elements.namedItem(firstError)
      if (input instanceof HTMLElement) input.focus()
      return
    }
    onSave(clean)
  }

  function field(key: BuyerField, label: string, placeholder?: string) {
    const error = submitted && errors[key]
    const optional =
      key === 'contact' || key === 'phone' || (key === 'kpp' && clean.inn.length === 12)
    return (
      <label className={s.field}>
        <span>
          {label}
          {optional && <small> (необязательно)</small>}
        </span>
        <input
          name={key}
          type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'}
          inputMode={key === 'inn' ? 'numeric' : undefined}
          value={draft[key]}
          placeholder={placeholder}
          maxLength={limits[key]}
          required={!optional}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `error-${key}` : undefined}
          onChange={(event) =>
            setDraft({
              ...draft,
              [key]: key === 'kpp' ? event.target.value.toUpperCase() : event.target.value,
            })
          }
        />
        {error && (
          <span id={`error-${key}`} role="alert" className={s.error}>
            {error}
          </span>
        )}
      </label>
    )
  }

  return (
    <Dialog title="Личный кабинет покупателя" onClose={onClose} wide>
      <form className={s.form} onSubmit={submit} noValidate>
        <p>После сохранения новые реквизиты появятся в заявке и обоих счетах.</p>
        {field('name', 'Название организации')}
        <div className={s.pair}>
          {field('inn', 'ИНН')}
          {field('kpp', 'КПП')}
        </div>
        {field('address', 'Адрес организации')}
        {field('email', 'Электронная почта')}
        <div className={s.pair}>
          {field('contact', 'Контактное лицо', 'Имя и фамилия')}
          {field('phone', 'Телефон', '+7 (___) ___-__-__')}
        </div>
        <div className={s.note}>Реквизиты сохраняются только в этом браузере.</div>
        <div className={s.actions}>
          <button
            type="button"
            className={s.reset}
            aria-label="Вернуть исходные реквизиты"
            title="Вернуть исходные реквизиты"
            onClick={() => {
              setDraft(initialBuyer)
              setSubmitted(false)
            }}
          >
            <RotateCcw size={15} />
            <span>Вернуть исходные</span>
          </button>
          <button type="button" className={s.cancel} onClick={onClose}>
            Отмена
          </button>
          <button type="submit" className={s.save}>
            <Check size={18} />
            Сохранить
          </button>
        </div>
      </form>
    </Dialog>
  )
}
