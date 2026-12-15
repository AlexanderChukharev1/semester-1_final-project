import './styles.css'
import museumLogo from './assets/museum.svg'

import { initController } from './ui/controller.ts'

import {
  MIN_QUANTITY,
  MAX_QUANTITY,
  MAX_COMMENT_LENGTH,
} from './domain/validation.ts'

const app = document.querySelector<HTMLDivElement>('#app')

if (!app) {
  throw new Error('Не найден элемент app.')
}

app.innerHTML = `
  <header class="header">
    <div class="header__content">
      <div>
        <h1 class="header__title">Музейные маршруты</h1>
        <p class="header__description">
          Выбирайте музейные экскурсии и бронируйте свободные места.
        </p>
      </div>

      <img
        class="header__logo"
        src="${museumLogo}"
        alt="Здание музея с колоннами"
        width="84"
        height="84"
      />
    </div>
  </header>

  <main class="page">
    <section class="panel catalog" aria-labelledby="catalog-title">
      <h2 id="catalog-title">Каталог экскурсий</h2>

      <div class="catalog__filters">
        <label class="field" for="search">
          Поиск по названию или описанию
          <input id="search" type="search" placeholder="Название экскурсии или описание" />
        </label>

        <label class="field" for="category">
          Категория
          <select id="category">
            <option value="all">Все категории</option>
            <option value="architecture">Архитектура</option>
            <option value="objects">Музейные предметы</option>
            <option value="city-history">История города</option>
          </select>
        </label>

        <button id="reset-filters" type="button" class="button button--secondary">
          Сбросить фильтры
        </button>
      </div>

      <div class="catalog__toolbar">
        <p>Найдено: <strong id="catalog-count">0</strong></p>

        <button id="reload" type="button" class="button button--secondary">
          Обновить данные
        </button>
      </div>

      <p id="catalog-message" role="status" aria-live="polite">
        Каталог ещё не загружен.
      </p>

      <div id="catalog-list" class="catalog__list"></div>
    </section>

    <div class="page__columns">
      <section class="panel details" aria-labelledby="details-title">
        <h2 id="details-title">Подробности экскурсии</h2>

        <div id="details-content">
          <p>Выберите экскурсию из каталога.</p>
        </div>
      </section>

      <section class="panel booking" aria-labelledby="booking-title">
        <h2 id="booking-title">Бронирование</h2>

        <p id="selected-item">Экскурсия не выбрана.</p>

        <form id="booking-form" class="booking__form" novalidate>
          <fieldset id="booking-fields" class="booking__fields">
            <legend>Данные заявки</legend>

            <label class="field" for="name">
              Имя
              <input
                id="name"
                name="name"
                type="text"
                autocomplete="given-name"
                minlength="2"
                maxlength="60"
                aria-describedby="name-error"
                required
              />
            </label>
            <p id="name-error" class="field-error" aria-live="polite"></p>

            <label class="field" for="email">
              Электронная почта
              <input
                id="email"
                name="email"
                type="email"
                autocomplete="email"
                maxlength="120"
                aria-describedby="email-error"
                required
              />
            </label>
            <p id="email-error" class="field-error" aria-live="polite"></p>

            <label class="field" for="quantity">
              Количество мест (${MIN_QUANTITY}–${MAX_QUANTITY})
              <input
                id="quantity"
                name="quantity"
                type="text"
                inputmode="numeric"
                value="1"
                aria-describedby="quantity-error"
                required
              />
            </label>
            <p id="quantity-error" class="field-error" aria-live="polite"></p>

            <label class="field" for="comment">
              <span>Комментарий: <span id="comment-count">0</span> / ${MAX_COMMENT_LENGTH}</span>
              <textarea
                id="comment"
                name="comment"
                maxlength="${MAX_COMMENT_LENGTH}"
                rows="4"
                aria-describedby="comment-error"
              ></textarea>
            </label>
            <p id="comment-error" class="field-error" aria-live="polite"></p>

            <button id="submit-booking" type="submit" class="button" disabled>
              Забронировать
            </button>
          </fieldset>

          <div class="booking__actions">
            <button id="save-draft" type="button" class="button button--secondary">
              Сохранить черновик
            </button>

            <button id="clear-form" type="button" class="button button--secondary">
              Очистить форму
            </button>
          </div>
        </form>

        <p id="booking-message" role="status" aria-live="polite"></p>
        <p id="storage-message" role="status" aria-live="polite"></p>
      </section>
    </div>

    <section class="panel bookings" aria-labelledby="bookings-title">
      <h2 id="bookings-title">Список заявок</h2>

      <p>Всего заявок: <strong id="bookings-count">0</strong></p>

      <p id="bookings-message" role="status" aria-live="polite">
        Заявки ещё не загружены.
      </p>

      <div id="bookings-list" class="bookings__list"></div>
    </section>
  </main>

  <footer class="footer">
    <p>Учебный проект. Все данные вымышлены.</p>
  </footer>
`

initController()