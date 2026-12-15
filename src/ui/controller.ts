// Состояние интерфейса и обработка действий. R2–R6.
import type {
  Booking,
  ItemWithRemaining,
  NewBooking,
} from '../models/types.ts'

import type { Filters } from '../domain/catalog.ts'
import type { Draft } from '../storage/draft.ts'

import {
  ApiError,
  getItems,
  getBookings,
  createBooking,
  cancelBooking,
} from '../api/client.ts'

import {
  BookingFieldError,
  isRecord,
  parseFormQuantity,
  validateNewBooking,
} from '../domain/validation.ts'

import {
  categoryNames,
  filterItems,
  isCategoryFilter,
} from '../domain/catalog.ts'

import {
  loadDraft,
  saveDraft,
  removeDraft,
} from '../storage/draft.ts'

import {
  loadFilters,
  saveFilters,
} from '../storage/filters.ts'

import { ItemCard } from '../components/item-card.ts'

type LoadState = 'idle' | 'loading' | 'ready' | 'error'
type Mutation = 'create' | 'cancel' | null

function getElement<T extends HTMLElement>(
  id: string,
  type: new () => T,
): T {
  const element = document.getElementById(id)

  if (!(element instanceof type)) {
    throw new Error(`Не найден элемент ${id}.`)
  }

  return element
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Произошла неизвестная ошибка.'
}

function setMessage(
  element: HTMLElement,
  message: string,
  state: 'normal' | 'error' | 'success' = 'normal',
): void {
  element.textContent = message
  element.classList.toggle('message--error', state === 'error')
  element.classList.toggle('message--success', state === 'success')
}

function createParagraph(text: string): HTMLParagraphElement {
  const paragraph = document.createElement('p')
  paragraph.textContent = text
  return paragraph
}

async function settle<T>(
  operation: () => Promise<T>,
): Promise<PromiseSettledResult<T>> {
  try {
    return {
      status: 'fulfilled',
      value: await operation(),
    }
  } catch (reason) {
    return {
      status: 'rejected',
      reason,
    }
  }
}

export function initController(): void {
  const search = getElement('search', HTMLInputElement)
  const category = getElement('category', HTMLSelectElement)
  const resetFiltersButton = getElement('reset-filters', HTMLButtonElement)
  const reloadButton = getElement('reload', HTMLButtonElement)

  const catalogList = getElement('catalog-list', HTMLDivElement)
  const catalogCount = getElement('catalog-count', HTMLElement)
  const catalogMessage = getElement('catalog-message', HTMLParagraphElement)

  const detailsContent = getElement('details-content', HTMLDivElement)
  const selectedItemText = getElement('selected-item', HTMLParagraphElement)

  const form = getElement('booking-form', HTMLFormElement)
  const fields = getElement('booking-fields', HTMLFieldSetElement)

  const nameInput = getElement('name', HTMLInputElement)
  const emailInput = getElement('email', HTMLInputElement)
  const quantityInput = getElement('quantity', HTMLInputElement)
  const commentInput = getElement('comment', HTMLTextAreaElement)
  const commentCount = getElement('comment-count', HTMLSpanElement)

  function updateCommentCount(): void {
    commentCount.textContent = String(commentInput.value.length)
  }

  commentInput.addEventListener('input', updateCommentCount)

  const submitButton = getElement('submit-booking', HTMLButtonElement)
  const saveDraftButton = getElement('save-draft', HTMLButtonElement)
  const clearFormButton = getElement('clear-form', HTMLButtonElement)

  const bookingMessage = getElement('booking-message', HTMLParagraphElement)
  const storageMessage = getElement('storage-message', HTMLParagraphElement)

  const bookingsList = getElement('bookings-list', HTMLDivElement)
  const bookingsCount = getElement('bookings-count', HTMLElement)
  const bookingsMessage = getElement('bookings-message', HTMLParagraphElement)

  const fieldInputs = {
    name: nameInput,
    email: emailInput,
    quantity: quantityInput,
    comment: commentInput,
  }

  const fieldErrors = {
    name: getElement('name-error', HTMLParagraphElement),
    email: getElement('email-error', HTMLParagraphElement),
    quantity: getElement('quantity-error', HTMLParagraphElement),
    comment: getElement('comment-error', HTMLParagraphElement),
  }

  let items: ItemWithRemaining[] | null = null
  let bookings: Booking[] | null = null

  let filters: Filters = {
    search: '',
    category: 'all',
  }

  let selectedId: string | null = null

  let itemsState: LoadState = 'idle'
  let bookingsState: LoadState = 'idle'

  let itemsError = ''
  let bookingsError = ''

  let loading = false
  let mutation: Mutation = null
  let needsRefresh = false

  const cards = new Map<string, ItemCard>()

  function getSelectedItem(): ItemWithRemaining | undefined {
    return items?.find(item => item.id === selectedId)
  }

  function isBusy(): boolean {
    return loading || mutation !== null
  }

  function syncControls(): void {
    const busy = isBusy()

    reloadButton.disabled = busy
    fields.disabled = mutation !== null

    submitButton.disabled =
      busy ||
      needsRefresh ||
      getSelectedItem() === undefined

    submitButton.textContent =
      mutation === 'create'
        ? 'Отправляем заявку...'
        : 'Забронировать'

    saveDraftButton.disabled = mutation !== null
    clearFormButton.disabled = mutation !== null

    form.setAttribute(
      'aria-busy',
      String(mutation === 'create'),
    )

    catalogList.setAttribute(
      'aria-busy',
      String(loading),
    )

    bookingsList.setAttribute(
      'aria-busy',
      String(loading || mutation === 'cancel'),
    )

    for (const button of bookingsList.querySelectorAll<HTMLButtonElement>('button')) {
      button.disabled = busy || needsRefresh
    }
  }

  function renderCatalog(): void {
    const visible = filterItems(items ?? [], filters)
    const existingIds = new Set((items ?? []).map(item => item.id))

    for (const [id, card] of cards) {
      if (!existingIds.has(id)) {
        card.remove()
        cards.delete(id)
      }
    }

    const fragment = document.createDocumentFragment()

    for (const item of visible) {
      let card = cards.get(item.id)

      if (!card) {
        card = new ItemCard()
        cards.set(item.id, card)
      }

      card.item = item
      card.toggleAttribute('data-selected', item.id === selectedId)

      fragment.append(card)
    }

    catalogList.replaceChildren(fragment)
    catalogCount.textContent = String(visible.length)

    if (itemsState === 'loading') {
      setMessage(
        catalogMessage,
        items === null
          ? 'Загрузка каталога...'
          : 'Обновление каталога. Показаны ранее полученные данные.',
      )
      return
    }

    if (itemsState === 'error') {
      setMessage(
        catalogMessage,
        `${itemsError} ${items === null
          ? 'Нажмите «Обновить данные».'
          : 'Показаны ранее полученные данные. Нажмите «Обновить данные».'
        }`,
        'error',
      )
      return
    }

    if (itemsState === 'idle') {
      setMessage(catalogMessage, 'Каталог ещё не загружен.')
      return
    }

    if (items === null || items.length === 0) {
      setMessage(catalogMessage, 'В каталоге пока нет экскурсий.')
      return
    }

    if (visible.length === 0) {
      setMessage(
        catalogMessage,
        'Ничего не найдено. Сбросьте фильтры.',
      )
      return
    }

    setMessage(catalogMessage, '')
  }

  function renderDetails(): void {
    const item = getSelectedItem()

    if (!item) {
      detailsContent.replaceChildren(
        createParagraph('Выберите экскурсию из каталога.'),
      )

      selectedItemText.textContent = 'Экскурсия не выбрана.'
      syncControls()
      return
    }

    const title = document.createElement('h3')
    title.textContent = item.title

    detailsContent.replaceChildren(
      title,
      createParagraph(`Категория: ${categoryNames[item.category]}`),
      createParagraph(item.description),
      createParagraph(`Продолжительность: ${item.feature}`),
      createParagraph(`Вместимость: ${item.capacity}`),
      createParagraph(`Свободно: ${item.remaining}`),
    )

    if (item.remaining === 0) {
      detailsContent.append(
        createParagraph('Свободных мест сейчас нет.'),
      )
    }

    selectedItemText.textContent =
      `${item.title}. Свободно мест: ${item.remaining}.`

    syncControls()
  }

  function renderBookings(): void {
    const rows = bookings ?? []
    const fragment = document.createDocumentFragment()

    for (const booking of rows) {
      const article = document.createElement('article')
      article.className = 'booking-card'

      const item = items?.find(item => item.id === booking.itemId)

      const title = document.createElement('h3')
      title.textContent = item?.title ?? booking.itemId

      const status = createParagraph(
        booking.status === 'active'
          ? 'Статус: активна (active)'
          : 'Статус: отменена (cancelled)',
      )

      status.className =
        booking.status === 'active'
          ? 'booking-card__status booking-card__status--active'
          : 'booking-card__status booking-card__status--cancelled'

      article.append(
        title,
        createParagraph(`Имя: ${booking.name}`),
        createParagraph(`Email: ${booking.email}`),
        createParagraph(`Количество мест: ${booking.quantity}`),
        createParagraph(`Комментарий: ${booking.comment || '—'}`),
        createParagraph(
          `Дата создания: ${new Date(booking.createdAt).toLocaleString('ru-RU')}`,
        ),
        status,
      )

      if (booking.status === 'active') {
        const button = document.createElement('button')

        button.type = 'button'
        button.className = 'button button--secondary'
        button.textContent = 'Отменить заявку'

        button.setAttribute(
          'aria-label',
          `Отменить заявку: ${booking.name}, ${title.textContent}`,
        )

        button.addEventListener('click', () => {
          void onCancel(booking.id)
        })

        article.append(button)
      }

      fragment.append(article)
    }

    bookingsList.replaceChildren(fragment)
    bookingsCount.textContent = String(rows.length)

    if (bookingsState === 'loading') {
      setMessage(
        bookingsMessage,
        bookings === null
          ? 'Загрузка заявок...'
          : 'Обновление списка. Показаны ранее полученные данные.',
      )
    } else if (bookingsState === 'error') {
      setMessage(
        bookingsMessage,
        `${bookingsError} ${bookings === null
          ? 'Нажмите «Обновить данные».'
          : 'Показаны ранее полученные данные. Нажмите «Обновить данные».'
        }`,
        'error',
      )
    } else if (bookingsState === 'idle') {
      setMessage(bookingsMessage, 'Заявки ещё не загружены.')
    } else if (rows.length === 0) {
      setMessage(bookingsMessage, 'Пока нет заявок.')
    } else {
      setMessage(bookingsMessage, '')
    }

    syncControls()
  }

  function clearFieldErrors(): void {
    for (const input of Object.values(fieldInputs)) {
      input.removeAttribute('aria-invalid')
    }

    for (const error of Object.values(fieldErrors)) {
      error.textContent = ''
    }
  }

  function showValidationError(error: unknown): void {
    setMessage(
      bookingMessage,
      getErrorMessage(error),
      'error',
    )

    if (error instanceof BookingFieldError && error.field !== 'itemId') {
      const input = fieldInputs[error.field]

      fieldErrors[error.field].textContent = error.message
      input.setAttribute('aria-invalid', 'true')
      input.focus()
    }
  }

  function readForm(): NewBooking {
    const data = new FormData(form)

    return validateNewBooking({
      itemId: selectedId,
      name: data.get('name'),
      email: data.get('email'),
      quantity: parseFormQuantity(data.get('quantity')),
      comment: data.get('comment'),
    })
  }

  function readDraft(): Draft {
    return {
      itemId: selectedId,
      name: nameInput.value,
      email: emailInput.value,
      quantity: quantityInput.value,
      comment: commentInput.value,
    }
  }

  function restoreDraft(): void {
    try {
      const draft = loadDraft()

      if (!draft) return

      selectedId = draft.itemId

      nameInput.value = draft.name
      emailInput.value = draft.email
      quantityInput.value = draft.quantity
      commentInput.value = draft.comment
      updateCommentCount()

      setMessage(
        storageMessage,
        'Черновик восстановлен.',
        'success',
      )
    } catch {
      setMessage(
        storageMessage,
        'Не удалось восстановить черновик: хранилище недоступно или данные повреждены.',
        'error',
      )
    }
  }

  function restoreFilters(): void {
    try {
      const saved = loadFilters()

      if (!saved) return

      filters = saved
      search.value = filters.search
      category.value = filters.category
    } catch {
      const previous = storageMessage.textContent

      setMessage(
        storageMessage,
        `${previous ? `${previous} ` : ''}Не удалось восстановить фильтры: хранилище недоступно или данные повреждены.`,
        'error',
      )
    }
  }

  function persistFilters(): void {
    try {
      saveFilters(filters)
    } catch {
      setMessage(
        storageMessage,
        'Не удалось сохранить фильтры.',
        'error',
      )
    }
  }

  function deleteDraft(): boolean {
    try {
      removeDraft()
      setMessage(storageMessage, '')
      return true
    } catch {
      setMessage(
        storageMessage,
        'Не удалось удалить сохранённый черновик.',
        'error',
      )
      return false
    }
  }

  function clearForm(keepSelection: boolean): void {
    form.reset()
    updateCommentCount()
    quantityInput.value = '1'

    clearFieldErrors()

    if (!keepSelection) {
      selectedId = null
    }

    renderCatalog()
    renderDetails()
  }

  async function refreshData(): Promise<boolean> {
    if (loading) return false

    loading = true
    itemsState = 'loading'
    bookingsState = 'loading'

    renderCatalog()
    renderBookings()
    syncControls()

    try {
      const itemsResult = await settle(getItems)
      const bookingsResult = await settle(getBookings)

      if (itemsResult.status === 'fulfilled') {
        items = itemsResult.value
        itemsState = 'ready'
        itemsError = ''

        if (
          selectedId !== null &&
          !items.some(item => item.id === selectedId)
        ) {
          selectedId = null

          setMessage(
            bookingMessage,
            'Выбранная экскурсия больше недоступна. Остальные поля сохранены.',
            'error',
          )
        }
      } else {
        itemsState = 'error'
        itemsError = getErrorMessage(itemsResult.reason)
      }

      if (bookingsResult.status === 'fulfilled') {
        bookings = bookingsResult.value
        bookingsState = 'ready'
        bookingsError = ''
      } else {
        bookingsState = 'error'
        bookingsError = getErrorMessage(bookingsResult.reason)
      }

      const success =
        itemsResult.status === 'fulfilled' &&
        bookingsResult.status === 'fulfilled'

      if (success) {
        needsRefresh = false
      }

      return success
    } finally {
      loading = false

      renderCatalog()
      renderDetails()
      renderBookings()
      syncControls()
    }
  }

  function mergeBooking(booking: Booking): void {
    if (bookings === null) return

    const index = bookings.findIndex(row => row.id === booking.id)

    if (index === -1) {
      bookings = [...bookings, booking]
    } else {
      bookings = bookings.map(row =>
        row.id === booking.id ? booking : row,
      )
    }

    bookings.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    renderBookings()
  }

  function handleMutationError(
    error: unknown,
    target: HTMLElement,
  ): void {
    const uncertain =
      error instanceof ApiError &&
      (error.kind !== 'http' || error.status >= 500)

    if (uncertain) {
      needsRefresh = true
    }

    const prefix =
      error instanceof ApiError && error.kind === 'http'
        ? `HTTP ${error.status}: `
        : ''

    const suffix = uncertain
      ? ' Результат операции неизвестен. Обновите данные перед повтором.'
      : ''

    setMessage(
      target,
      `${prefix}${getErrorMessage(error)}${suffix}`,
      'error',
    )
  }

  async function onSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault()

    if (isBusy() || needsRefresh) return

    clearFieldErrors()

    if (!getSelectedItem()) {
      setMessage(
        bookingMessage,
        'Сначала выберите экскурсию.',
        'error',
      )
      return
    }

    let input: NewBooking

    try {
      input = readForm()
    } catch (error) {
      showValidationError(error)
      return
    }

    mutation = 'create'

    setMessage(bookingMessage, 'Отправляем заявку...')
    syncControls()

    try {
      let created: Booking

      try {
        created = await createBooking(input)
      } catch (error) {
        handleMutationError(error, bookingMessage)
        return
      }

      clearForm(true)
      deleteDraft()
      mergeBooking(created)

      setMessage(
        bookingMessage,
        'Заявка успешно сохранена.',
        'success',
      )

      const refreshed = await refreshData()

      if (!refreshed) {
        needsRefresh = true

        setMessage(
          bookingMessage,
          'Заявка сохранена, но обновить данные не удалось. Нажмите «Обновить данные».',
          'error',
        )
      }
    } finally {
      mutation = null
      syncControls()
    }
  }

  async function onCancel(id: string): Promise<void> {
    if (isBusy() || needsRefresh) return

    mutation = 'cancel'

    setMessage(bookingsMessage, 'Отменяем заявку...')
    syncControls()

    try {
      let cancelled: Booking

      try {
        cancelled = await cancelBooking(id)
      } catch (error) {
        handleMutationError(error, bookingsMessage)
        return
      }

      mergeBooking(cancelled)

      const refreshed = await refreshData()

      if (refreshed) {
        setMessage(
          bookingsMessage,
          'Заявка отменена.',
          'success',
        )
      } else {
        needsRefresh = true

        setMessage(
          bookingsMessage,
          'Заявка отменена, но обновить данные не удалось. Нажмите «Обновить данные».',
          'error',
        )
      }
    } finally {
      mutation = null
      syncControls()
    }
  }

  search.addEventListener('input', () => {
    filters.search = search.value

    persistFilters()
    renderCatalog()
  })

  category.addEventListener('change', () => {
    if (!isCategoryFilter(category.value)) return

    filters.category = category.value

    persistFilters()
    renderCatalog()
  })

  resetFiltersButton.addEventListener('click', () => {
    filters = {
      search: '',
      category: 'all',
    }

    search.value = ''
    category.value = 'all'

    persistFilters()
    renderCatalog()
  })

  reloadButton.addEventListener('click', () => {
    if (isBusy()) return

    const previousSelection = selectedId

    void refreshData().then(success => {
      if (
        success &&
        (previousSelection === null || selectedId !== null)
      ) {
        setMessage(
          bookingMessage,
          'Данные обновлены.',
          'success',
        )
      }
    })
  })

  catalogList.addEventListener('defense-select', event => {
    if (mutation !== null) return
    if (!(event instanceof CustomEvent)) return

    const detail: unknown = event.detail

    if (!isRecord(detail) || typeof detail.id !== 'string') return

    if (!items?.some(item => item.id === detail.id)) return

    selectedId = detail.id

    for (const [id, card] of cards) {
      card.toggleAttribute('data-selected', id === selectedId)
    }

    clearFieldErrors()
    setMessage(bookingMessage, '')
    renderDetails()
  })

  form.addEventListener('submit', event => {
    void onSubmit(event)
  })

  form.addEventListener('input', event => {
    const target = event.target

    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement
    ) {
      target.removeAttribute('aria-invalid')

      const error = document.getElementById(`${target.id}-error`)

      if (error) {
        error.textContent = ''
      }
    }
  })

  saveDraftButton.addEventListener('click', () => {
    try {
      saveDraft(readDraft())

      setMessage(
        storageMessage,
        'Черновик сохранён.',
        'success',
      )
    } catch {
      setMessage(
        storageMessage,
        'Не удалось сохранить черновик.',
        'error',
      )
    }
  })

  clearFormButton.addEventListener('click', () => {
    clearForm(false)
    setMessage(bookingMessage, '')

    if (deleteDraft()) {
      setMessage(
        storageMessage,
        'Форма и черновик очищены.',
        'success',
      )
    }
  })

  restoreDraft()
  restoreFilters()

  renderCatalog()
  renderDetails()
  renderBookings()

  void refreshData()
}