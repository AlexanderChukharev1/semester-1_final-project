// Custom Element карточки предложения. R2, R7.
import type { Category, ItemWithRemaining } from '../models/types.ts'

const categoryNames: Record<Category, string> = {
  architecture: 'Архитектура',
  objects: 'Музейные предметы',
  'city-history': 'История города',
}

export class ItemCard extends HTMLElement {
  private current: ItemWithRemaining | null = null

  private titleText = document.createElement('h3')
  private categoryText = document.createElement('p')
  private featureText = document.createElement('p')
  private capacityText = document.createElement('p')
  private remainingText = document.createElement('p')
  private button = document.createElement('button')

  constructor() {
    super()

    const style = document.createElement('style')

    style.textContent = `
      :host {
        display: block;
        min-width: 0;
        font-family: inherit;
      }

      article {
        display: grid;
        gap: 8px;
        height: 100%;
        box-sizing: border-box;
        padding: 16px;
        background: var(--color-surface, white);
        color: var(--color-text, #263b31);
        border: 1px solid var(--color-border, #d7dfd6);
        border-radius: 12px;
      }

      h3 {
        margin: 0;
        font-size: 18px;
        overflow-wrap: anywhere;
      }

      p {
        margin: 0;
        overflow-wrap: anywhere;
      }

      button {
        width: 100%;
        padding: 10px 16px;
        font: inherit;
        color: white;
        background: var(--color-primary, #315b47);
        border: 0;
        border-radius: 7px;
        cursor: pointer;
      }

      button:hover:not(:disabled) {
        background: var(--color-primary-hover, #254635);
      }

      button:disabled {
        background: var(--color-disabled, #e4e8e0);
        color: var(--color-muted, #596553);
        cursor: not-allowed;
      }

      button:focus-visible {
        outline: 3px solid var(--color-focus, #a15c00);
        outline-offset: 3px;
      }
    `

    const article = document.createElement('article')

    this.button.type = 'button'

    article.append(
      this.titleText,
      this.categoryText,
      this.featureText,
      this.capacityText,
      this.remainingText,
      this.button,
    )

    const shadow = this.attachShadow({ mode: 'open' })

    shadow.append(style, article)

    this.render()
  }

  set item(value: ItemWithRemaining) {
    this.current = value
    this.render()
  }

  private render(): void {
    const item = this.current

    if (!item) {
      this.titleText.textContent = 'Ожидаю данные'
      this.categoryText.textContent = ''
      this.featureText.textContent = ''
      this.capacityText.textContent = ''
      this.remainingText.textContent = ''
      this.button.textContent = 'Выбрать'
      this.button.disabled = true
      return
    }

    this.titleText.textContent = item.title
    this.categoryText.textContent = categoryNames[item.category]
    this.featureText.textContent = `Продолжительность: ${item.feature}`
    this.capacityText.textContent = `Вместимость: ${item.capacity}`
    this.remainingText.textContent = `Свободно: ${item.remaining}`

    this.button.textContent = 'Выбрать'
    this.button.disabled = false
  }

  private onSelect = () => {
    if (!this.current) return

    this.dispatchEvent(
      new CustomEvent('defense-select', {
        detail: { id: this.current.id },
        bubbles: true,
        composed: true,
      }),
    )
  }

  connectedCallback(): void {
    this.button.addEventListener('click', this.onSelect)
  }

  disconnectedCallback(): void {
    this.button.removeEventListener('click', this.onSelect)
  }
}

customElements.define('item-card', ItemCard)