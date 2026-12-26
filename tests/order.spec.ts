import { readFile } from 'node:fs/promises'
import { expect, type Page, test } from '@playwright/test'

async function scenario(page: Page, name: string) {
  await page.getByRole('button', { name: /История/ }).click()
  const picker = page.getByRole('dialog')
  await picker.getByRole('button', { name: new RegExp(name) }).click()
  await expect(picker).not.toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Заявка №853933/i })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
})

test('Шкала переключает этапы по значку, подписи и с клавиатуры', async ({ page }) => {
  const rail = page.getByRole('list', { name: 'Ход обработки' })
  const steps = rail.getByRole('button')
  const card = page.getByRole('region', { name: 'Счёт' })
  await expect(steps).toHaveCount(4)
  await expect(steps.nth(2)).toHaveAttribute('aria-current', 'step')
  await page.getByRole('button', { name: 'Поиск по товарам' }).click()
  await page.getByRole('searchbox').fill('sinikon')
  await steps.nth(0).locator('span').click()
  await expect(page.getByRole('searchbox')).toHaveCount(0)
  await expect(card).toContainText('Не выставлен')
  await expect(page.locator('tbody tr[data-status=matched]')).toHaveCount(0)
  await steps.nth(1).press('Enter')
  await expect(steps.nth(1)).toBeFocused()
  await expect(card).toContainText('54 734 ₽')
  await steps.nth(2).press('Space')
  await expect(card).toContainText('131 786 ₽')
  await steps.nth(3).click()
  await expect(card).toContainText('136 746 ₽')
  await expect(card).toContainText('Не оплачен')
  await scenario(page, 'Оплата получена')
  await expect(card.getByText('Оплачен', { exact: true })).toBeVisible()
  await expect(steps.nth(3)).toHaveAttribute('aria-current', 'step')
  await steps.nth(2).click()
  await expect(card).toContainText('131 786 ₽')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('Поиск и фильтры не меняют счёт', async ({ page }) => {
  const rows = page.locator('tbody tr')
  await expect(rows).toHaveCount(10)
  await page.getByRole('button', { name: 'Поиск по товарам' }).click()
  const box = page.getByRole('searchbox')
  await expect(box).toBeFocused()
  await box.fill('stk-003')
  await expect(rows).toHaveCount(1)
  await rows.getByRole('button').press('Enter')
  await expect(page.getByRole('dialog')).toContainText('STK-003')
  await page.keyboard.press('Escape')
  await expect(rows.getByRole('button')).toBeFocused()
  await box.fill('нет совпадений')
  await page.getByRole('button', { name: 'Сбросить фильтры' }).click()
  await expect(rows).toHaveCount(10)
  await page.getByRole('button', { name: /Тройник DN160.*4 шт/ }).click()
  await expect(rows).toHaveCount(1)
  await expect(page.getByRole('heading', { name: /Спецификация/i })).toBeFocused()
  await expect(rows).toContainText('Ожидает подбора')
  await expect(rows).not.toContainText('₽')
  await expect(page.getByRole('region', { name: 'Счёт' })).toContainText('131 786 ₽')
  await rows.getByRole('button').click()
  await expect(page.getByRole('dialog')).toContainText('не включена')
  await expect(page.locator('dialog img')).toHaveCSS('filter', 'grayscale(1)')
})

test('Реквизиты, шаги и навигация с клавиатуры', async ({ page }) => {
  const open = page.getByRole('button', { name: /Реквизиты покупателя/ })
  await open.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('Электронная почта')).toHaveValue('buyer@example.com')
  await expect(dialog.getByLabel('ИНН')).toHaveValue('0000000000')
  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
  await page.getByRole('button', { name: 'Этапы заявки' }).click()
  await expect(dialog.locator('[aria-current=step]')).toContainText('Часть предложения готова')
  await dialog.getByRole('button', { name: 'Закрыть' }).click()
  await expect(dialog).toHaveCount(0)
})

test('Сохранённые реквизиты обновляют заявку и оба документа', async ({ page }) => {
  const account = page.getByRole('button', { name: /Реквизиты покупателя/ })
  const dialog = page.getByRole('dialog')
  const name = dialog.getByLabel('Название организации')
  const save = dialog.getByRole('button', { name: 'Сохранить' })
  const fields = {
    name: 'ООО «Маяк»',
    inn: '0123456789',
    kpp: '012301001',
    address: 'Казань, ул. Садовая, д. 2',
    email: 'orders@example.com',
    phone: '+7 (000) 000-00-00',
    contact: 'Ирина Соколова',
  }
  await account.click()
  await expect(name).toHaveValue('ООО Учебный покупатель')
  await expect(dialog.getByLabel('Адрес организации')).toHaveValue('Учебный адрес, дом 0')
  await expect(dialog.getByRole('heading')).toHaveText('Личный кабинет покупателя')
  await expect(save).toBeInViewport()
  for (const [key, value] of Object.entries(fields))
    await dialog.locator(`input[name=${key}]`).fill(value)
  await save.click()
  await expect(account).toContainText(fields.name)
  await expect(page.locator('footer')).toContainText(fields.name)
  for (const n of [2, 3]) {
    await page.locator('ol[aria-label] button').nth(n).click()
    await page.getByRole('button', { name: 'Посмотреть счёт' }).click()
    const sheet = dialog.getByRole('img')
    for (const value of Object.values(fields)) await expect(sheet).toContainText(value)
    await expect(sheet).not.toContainText('buyer@example.com')
    await page.keyboard.press('Escape')
  }
  await page.reload()
  await expect(account).toContainText(fields.name)
  await account.click()
  for (const [key, value] of Object.entries(fields))
    await expect(dialog.locator(`input[name=${key}]`)).toHaveValue(value)
  await dialog.getByRole('button', { name: /Вернуть исходные/ }).click()
  await expect(name).toHaveValue('ООО Учебный покупатель')
  await expect(dialog.getByLabel('Адрес организации')).toHaveValue('Учебный адрес, дом 0')
  await save.click()
  await page.reload()
  await expect(account).toContainText('Покупатель')
  await expect(page.locator('footer')).toContainText('ООО Учебный покупатель')
  await page.getByRole('button', { name: 'Посмотреть счёт' }).click()
  await expect(dialog.getByRole('img')).toContainText('Учебный адрес, дом 0')
  await expect(dialog.getByRole('img')).not.toContainText(fields.name)
})

test('Ошибка ввода, отмена и Escape не изменяют плательщика', async ({ page }) => {
  const open = page.getByRole('button', { name: /Реквизиты покупателя/ })
  const dialog = page.getByRole('dialog')
  await open.click()
  await dialog.getByLabel('Название организации').fill('Новая компания')
  await dialog.getByLabel('ИНН').fill('123')
  await dialog.getByRole('button', { name: 'Сохранить' }).click()
  await expect(dialog.getByRole('alert')).toContainText('10 или 12 цифр')
  await dialog.getByRole('button', { name: 'Отмена' }).click()
  await expect(open).toContainText('Покупатель')
  await open.click()
  await expect(dialog.getByLabel('ИНН')).toHaveValue('0000000000')
  await dialog.getByLabel('Название организации').fill('Новая компания')
  await page.keyboard.press('Escape')
  await expect(open).toContainText('Покупатель')
})

test('Смена сценария сбрасывает поиск и не оставляет устаревшие товары', async ({ page }) => {
  await page.getByRole('button', { name: 'Поиск по товарам' }).click()
  await page.getByRole('searchbox').fill('sinikon')
  await page.getByRole('button', { name: /В подборе 1/ }).click()
  await expect(page.locator('tbody tr')).toHaveCount(0)
  await scenario(page, 'Предложение готово')
  await expect(page.getByRole('searchbox')).toHaveCount(0)
  await expect(page.locator('tbody tr')).toHaveCount(10)
  await page.getByRole('button', { name: /В подборе 0/ }).click()
  await expect(page.getByText('Все товары подобраны.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Счёт' })).toContainText('136 746 ₽')
})

test('Все сценарии и реальные файлы двух счетов', async ({ page }) => {
  const link = page.getByRole('link', { name: /Скачать счёт/ })
  const card = page.getByRole('region', { name: 'Счёт' })
  for (const [name, count, amount, payment, file] of [
    ['Заявка получена', 0, 'Ждём цены', 'Не выставлен', null],
    ['Подбираем товары', 4, '54 734 ₽', 'Не выставлен', null],
    ['Часть предложения', 9, '131 786 ₽', 'Не оплачен', 'invoice-853933-1.pdf'],
    ['Предложение готово', 10, '136 746 ₽', 'Не оплачен', 'invoice-853933-2.pdf'],
    ['Оплата получена', 10, '136 746 ₽', 'Оплачен', 'invoice-853933-2.pdf'],
  ] as const) {
    await scenario(page, name)
    await expect(page.locator('tbody tr[data-status=matched]')).toHaveCount(count)
    await expect(card).toContainText(amount)
    await expect(card.getByText(payment, { exact: true })).toBeVisible()
    if (file) await expect(card).toContainText(count === 9 ? '№853933-1' : '№853933-2')
    if (!file) {
      await expect(link).toHaveCount(0)
      continue
    }
    await page.getByRole('button', { name: 'Посмотреть счёт' }).click()
    const preview = page.getByRole('dialog')
    const save = preview.getByRole('link', { name: /Скачать счёт/ })
    await expect(save).toHaveAttribute('href', /^blob:/)
    const previewUrl = await save.getAttribute('href')
    await expect(preview.getByRole('link')).toHaveCount(1)
    await expect(preview.locator('a svg[role="img"], button svg[role="img"]')).toHaveCount(0)
    await expect(preview.getByRole('img')).toContainText('ООО Учебный покупатель')
    await expect(preview.getByRole('img')).toContainText('Учебный адрес, дом 0')
    await expect(preview.getByRole('img')).toContainText(amount.replace(' ₽', ',00 руб.'))
    await page.keyboard.press('Escape')
    expect(await link.getAttribute('href')).toBe(previewUrl)
    const downloading = page.waitForEvent('download', { timeout: 5000 })
    await link.click()
    const downloaded = await downloading
    expect(downloaded.suggestedFilename()).toBe(file)
    const actual = await readFile(await downloaded.path())
    expect(actual.subarray(0, 5).toString()).toBe('%PDF-')
    expect(actual.length).toBeGreaterThan(10000)
  }
  await page.reload()
  await expect(card).toContainText('131 786 ₽')
})

test('Масштаб меняется внутри кабинета и не скачивает документ', async ({ page }) => {
  const unexpected: string[] = []
  page.on('download', () => unexpected.push('download'))
  page.on('popup', () => unexpected.push('popup'))
  const url = page.url()
  const open = page.getByRole('button', { name: 'Посмотреть счёт' })
  await open.press('Enter')
  const preview = page.getByRole('dialog')
  const sheet = preview.getByRole('img')
  const viewport = preview.getByRole('region', { name: 'Лист счёта' })
  const plus = preview.getByRole('button', { name: 'Увеличить счёт' })
  const minus = preview.getByRole('button', { name: 'Уменьшить счёт' })
  const fit = preview.getByRole('button', { name: 'Весь лист' })
  const size = () => sheet.evaluate((el) => el.getBoundingClientRect().width)
  const original = await size()
  expect(original).toBeGreaterThan(100)
  await expect(minus).toBeDisabled()
  await sheet.click()
  await plus.press('Enter')
  await expect(preview.locator('output')).toHaveText('150%')
  expect(await size()).toBeGreaterThan(original * 1.4)
  await minus.click()
  await expect(preview.locator('output')).toHaveText('100%')
  for (let n = 0; n < 6; n++) await plus.click()
  await expect(plus).toBeDisabled()
  await expect(preview.locator('output')).toHaveText('400%')
  await viewport.evaluate((el) => el.scrollTo(el.scrollWidth, el.scrollHeight))
  await expect
    .poll(() => viewport.evaluate((el) => el.scrollLeft > 0 && el.scrollTop > 0))
    .toBe(true)
  await expect(preview.getByRole('link', { name: /Скачать счёт/ })).toBeInViewport()
  await fit.click()
  expect(await size()).toBeCloseTo(original, 0)
  expect(await viewport.evaluate((el) => el.scrollTop + el.scrollLeft)).toBe(0)
  await plus.click()
  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
  await open.click()
  await expect(preview.locator('output')).toHaveText('100%')
  expect(page.url()).toBe(url)
  expect(unexpected).toEqual([])
})

test('После сброса поиск и фильтры сохраняют порядок Tab', async ({ page }) => {
  const reset = page.getByRole('button', { name: 'Сбросить фильтры' })
  const search = page.getByRole('button', { name: 'Поиск по товарам' })
  const field = page.getByRole('searchbox')
  await search.press('Enter')
  await field.fill('zzzz')
  await reset.press('Enter')
  await expect(field).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.locator('tbody button').first()).toBeFocused()
  await search.press('Enter')
  await scenario(page, 'Предложение готово')
  await page.getByRole('button', { name: /В подборе 0/ }).click()
  await reset.press('Enter')
  await expect(page.getByRole('button', { name: /Все 10/ })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: /Подобраны 10/ })).toBeFocused()
})

test('Этапы объясняют частичное предложение и замену счёта', async ({ page }) => {
  const card = page.getByRole('region', { name: 'Счёт' })
  await expect(card).toContainText('Счёт за 9 из 10')
  await expect(card).toContainText('заменим счёт')
  await expect(card).toContainText('Сумма может измениться')
  await page.getByRole('button', { name: 'Этапы заявки' }).click()
  const steps = page.locator('dialog li')
  await expect(steps.nth(1)).toContainText('Первые товары найдены')
  await expect(steps.nth(3)).toContainText('Когда подберём все товары')
})

test('Пропавшая иллюстрация не мешает сверить товар', async ({ page }) => {
  await page.route('**/products/long.webp', (route) => route.abort())
  await page.reload()
  const first = page.locator('tbody tr').first()
  await expect(first.locator('svg.lucide-package')).toBeVisible()
  await first.getByRole('button').click()
  await expect(page.locator('dialog')).toContainText('STK-001')
})

test('На коротком экране видны начало списка, реквизиты и кнопка скачивания', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await expect(page.getByText('Реквизиты', { exact: true })).toBeInViewport()
  await expect(page.getByRole('link', { name: /Скачать счёт/ })).toBeInViewport()
  await expect(page.locator('tbody th strong').first()).toBeInViewport({ ratio: 0.7 })
})

test('Нет горизонтального переполнения и все миниатюры доступны', async ({ page }) => {
  for (const width of [320, 375, 430, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    )
    const thumbs = page.locator('tbody img')
    const firstRow = page.locator('tbody tr').first()
    await expect(firstRow.getByText('01', { exact: true })).toBeVisible()
    await expect(firstRow.locator('svg.lucide-chevron-right')).toBeVisible()
    if (width <= 760) await expect(page.getByText('Реквизиты', { exact: true })).toBeVisible()
    await expect(thumbs).toHaveCount(10)
    await thumbs.evaluateAll((nodes) =>
      Promise.all(nodes.map((el) => (el as HTMLImageElement).decode())),
    )
    expect(
      await page
        .locator('td, th, h1, header, main')
        .evaluateAll((nodes) =>
          nodes.filter((el) => el.clientWidth + 2 < el.scrollWidth).map((el) => el.textContent),
        ),
    ).toEqual([])
  }
})
