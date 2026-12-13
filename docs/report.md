# Отчёт о тестировании

## Среда тестирования

- Проект: Музейные маршруты.
- Версия: 0.1.1.
- HEAD на момент проверки: 2739c19.
- ОС: Windows 11 Pro.
- Node.js: v24.22.0.
- npm: 11.19.1.
- Vite: 8.3.1.
- Браузер: Яндекс Браузер.

Исходные данные восстановлены командой npm run seed:
12 экскурсий, 3 категории, 0 заявок.
Начальные остатки item-a и item-b — 5 и 8 соответственно.
Для тестирования использованы вымышленные данные.

## Ручное тестирование

| ID | Условия | Фактический результат | Статус | Свидетельство |
| --- | --- | --- | --- | --- |
| S01 | Запуск после seed | 12 экскурсий, 3 категории, 0 заявок, остатки 5/8. Ошибок в Console нет | Пройдено | UI, Console, API |
| S02 | Поиск, фильтрация, скрытие выбранной карточки | Регистр и крайние пробелы не влияют на поиск. Счётчик корректен, выбор и форма сохранены, сброс работает | Пройдено | UI |
| S03 | Некорректные поля и граничные значения количества | Некорректные значения отклонены без изменения данных. Значения 1, 5 и « 2 » приняты | Пройдено | UI, Network |
| S04 | Сохранение черновика, перезагрузка, очистка | Поля и выбор восстановлены. После очистки черновик удалён, серверные заявки сохранены | Пройдено | UI, localStorage |
| S05 | Перезагрузка с фильтрами, повреждение JSON хранилищ | Фильтры восстановлены. Ошибки обработаны, интерфейс работает, посторонние ключи сохранены | Пройдено | UI, Storage |
| S06 | Бронирование, превышение лимита, отмена | Статусы и остатки соответствуют последовательности S06 | Пройдено | Network, bookings.json |
| S07 | Двойная отправка при медленной сети | Отправлен один POST, создана одна заявка. После завершения отправка доступна | Пройдено | Network, UI |
| S08 | HTTP-ошибка и сетевая ошибка | Ошибки различаются, ложного успеха нет, ввод сохранён. После восстановления связи повтор доступен | Пройдено | Network, UI |
| S09 | Успешный POST и ошибочный GET | Заявка сохранена, ошибка обновления отображена отдельно. Повторного POST нет | Пройдено | Network, UI, bookings.json |
| S10 | Прямые корректные и некорректные HTTP-запросы | Получены статусы и коды по контракту. Ошибочные запросы не изменили данные | Пройдено | curl, Get-FileHash |
| S11 | Перезапуск Node.js без seed | Заявки, статусы, остатки и хеш файла сохранены | Пройдено | API, Get-FileHash |
| S12 | Ошибки чтения и записи на копии данных | Получен 500 STORAGE_ERROR. Потери данных нет. Повреждённый файл не заменён seed | Пройдено | curl, Get-FileHash |
| S13 | HTML-теги в комментарии | Теги отображаются буквально до и после перезагрузки. HTML-элемент не создан | Пройдено | UI, Console |
| S14 | Ширина 360 и 1280 px, клавиатура, переподключение компонента | Горизонтальной прокрутки нет, фокус виден, клавиатура работает. После пяти переподключений одно нажатие создаёт одно событие, выходящее из Shadow DOM | Пройдено | UI, Console |
| S15 | Ошибка типов, исправление, build и preview | Ошибка типов остановила сборку. После исправления сборка успешна, API и SVG доступны. Изменение исходника без build не повлияло на preview | Пройдено | PowerShell, Network, UI |
| S18 | Запуск чистой копии, прохождение quantity, изменение ограничения | npm ci, seed, typecheck, build и start выполнены успешно. Проверено прохождение quantity от формы до JSON. При изменении MAX_QUANTITY с 5 до 3 количество 3 принято, 4 отклонено клиентом и сервером | Пройдено | PowerShell, Network, UI, bookings.json |

S16, S17, Compose и U1–U4 не выполнялись.

Ограничения проекта: один серверный процесс, последовательная обработка запросов, файловое JSON-хранилище.

## S06. Проверка лимитов

A — item-a, B — item-b.
Между шагами seed не выполнялся.

Идентификаторы созданных заявок:

- a1: 99b64dad-8c91-49cd-b4aa-8b9d4a7daa8c
- a2: c06fe594-2371-4565-ab6f-789e3ae5a25b
- b1: b5f6e422-50a2-4d14-98fa-958d14b8d593
- a3: c27fc955-2f30-4419-abf5-300ec84326fb

| Шаг | Действие | Фактический результат | Остаток A/B |
| --- | --- | --- | --- |
| 0 | Начальное состояние | Заявок нет | 5/8 |
| 1 | Создать A, количество 4 | 201, создана a1 | 1/8 |
| 2 | Создать A, количество 1 | 201, создана a2 | 0/8 |
| 3 | Создать A, количество 1 | 409 CAPACITY_EXCEEDED, запись не создана, ввод сохранён | 0/8 |
| 4 | Создать B, количество 3 | 201, создана b1 | 0/5 |
| 5 | Отменить a1 | 200, статус cancelled | 4/5 |
| 6 | Повторить отмену a1 через PATCH | 200, статус cancelled сохранён | 4/5 |
| 7 | Создать A, количество 2 | 201, создана a3 | 2/5 |
| 8 | Обновить страницу и перезапустить сервер | Данные сохранены | 2/5 |

Итог S06: 4 заявки, из них 3 active и 1 cancelled.
Активных забронированных мест A/B — 3/3.

## S10. Прямые HTTP-запросы

Воспроизводимые запросы PowerShell:

```powershell
$base = "http://127.0.0.1:3001/api"

'{"itemId":"item-b","name":"Ivan","email":"ivan@example.com","quantity":1}' | curl.exe -i -X POST "$base/bookings" -H "Content-Type: application/json" --data-binary '@-'

$countBefore = (Invoke-RestMethod "$base/bookings").Count
$hashBefore = (Get-FileHash .runtime/bookings.json).Hash
$remainingBefore = (Invoke-RestMethod "$base/items/item-b").remaining

'{"itemId":"item-b","name":"Ivan","email":"ivan@example.com","quantity":"2"}' | curl.exe -i -X POST "$base/bookings" -H "Content-Type: application/json" --data-binary '@-'

'{"itemId":"item-b","name":"Ivan","email":"ivan@example.com","quantity":0}' | curl.exe -i -X POST "$base/bookings" -H "Content-Type: application/json" --data-binary '@-'

'{"itemId":"item-b","name":"Ivan","email":"ivan@example.com","quantity":6}' | curl.exe -i -X POST "$base/bookings" -H "Content-Type: application/json" --data-binary '@-'

'{"itemId":"item-b","name":"Ivan","email":"ivan@example.com","quantity":1.5}' | curl.exe -i -X POST "$base/bookings" -H "Content-Type: application/json" --data-binary '@-'

'{"itemId":"item-b","name":"Ivan","email":"ivanmail.ru","quantity":1}' | curl.exe -i -X POST "$base/bookings" -H "Content-Type: application/json" --data-binary '@-'

'{"itemId":"item-b","name":"Ivan","email":"ivan@example.com","quantity":1,"status":"active"}' | curl.exe -i -X POST "$base/bookings" -H "Content-Type: application/json" --data-binary '@-'

'{"itemId":"item-unknown","name":"Ivan","email":"ivan@example.com","quantity":1}' | curl.exe -i -X POST "$base/bookings" -H "Content-Type: application/json" --data-binary '@-'

'{"itemId":' | curl.exe -i -X POST "$base/bookings" -H "Content-Type: application/json" --data-binary '@-'

'{"itemId":"item-b","name":"Ivan","email":"ivan@example.com","quantity":1}' | curl.exe -i -X POST "$base/bookings" -H "Content-Type: text/plain" --data-binary '@-'

curl.exe -i -X DELETE "$base/bookings"

curl.exe -i "$base/unknown"

(Invoke-RestMethod "$base/bookings").Count -eq $countBefore
(Get-FileHash .runtime/bookings.json).Hash -eq $hashBefore
(Invoke-RestMethod "$base/items/item-b").remaining -eq $remainingBefore
```

| Запрос | Фактический HTTP | Код ошибки |
| --- | --- | --- |
| Корректная заявка | 201 | — |
| Количество строкой | 400 | VALIDATION_ERROR |
| Количество 0 | 400 | VALIDATION_ERROR |
| Количество 6 | 400 | VALIDATION_ERROR |
| Дробное количество | 400 | VALIDATION_ERROR |
| Некорректный email | 400 | VALIDATION_ERROR |
| Лишнее поле status | 400 | VALIDATION_ERROR |
| Несуществующий itemId | 404 | NOT_FOUND |
| Повреждённый JSON | 400 | INVALID_JSON |
| Неверный Content-Type | 415 | UNSUPPORTED_MEDIA_TYPE |
| Метод DELETE | 405 | METHOD_NOT_ALLOWED |
| Несуществующий маршрут | 404 | NOT_FOUND |

Для ответа 405 присутствует заголовок Allow: GET, POST.

После ошибочных запросов количество заявок, хеш файла и остаток мест не изменились. Все три сравнения вернули True.

## Исследованные риски

### Риск 1. Недоступность API в режиме preview

- Воспроизведение: запуск preview без работающего Backend.
- Гипотеза: без Backend запросы к API не выполняются.
- Причина: прокси Vite не может подключиться к серверу Node.js.
- Проверка: запросы завершились ошибкой.
- Повторная проверка: после запуска Backend каталог и заявки успешно загрузились.
- Соседняя проверка: приложение успешно запущено через npm start.
- Результат: гипотеза подтверждена.
- Свидетельство: Network, S15.

### Риск 2. Потеря данных при ошибке записи

- Воспроизведение: создание директории bookings.json.tmp вместо временного файла в копии хранилища.
- Гипотеза: при ошибке записи исходный файл останется неизменным.
- Проверка: сервер вернул 500 STORAGE_ERROR, хеш исходного файла не изменился.
- Повторная проверка: после удаления директории заявка успешно создана, получен 201.
- Соседняя проверка: повреждённый JSON не перезаписывается при чтении и перезапуске сервера.
- Результат: гипотеза подтверждена, потери данных нет.
- Свидетельство: curl, Get-FileHash, S12.