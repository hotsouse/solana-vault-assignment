# ChainCase — финальный отчёт Week 14

Вариант B, собственный MVP. Проверенная техническая ревизия — [`20a7ff0`](https://github.com/hotsouse/chaincase/commit/20a7ff003007e60abdf34f85900155f473ab53f8). Аудит выполнен 26 ноября 2026 года. Ветка сдачи сохраняет эту ревизию с последующими изменениями документации.

ChainCase показывает расхождения между финализированным SPL-переводом и платёжными статусами продавца и провайдера. Отчёт разделяет наблюдения из RPC и внешние утверждения. Payment Cases добавляет публичную регистрацию обязательства по хешу и возвратный депозит в тестовых SOL.

## Соответствие странице 8 методички

| Требование | Статус | Доказательство |
|---|---|---|
| Вариант B согласован с преподавателем | NOT VERIFIED | Подтверждение не предоставлено. |
| Своя программа в Devnet и её адрес в README | PASS | Исполняемый аккаунт подтверждён. Адрес согласован с исходником, Anchor и IDL. [README](../README.md#week-14--payment-cases) |
| Несколько действий, хотя бы один PDA, работа с SOL или токенами | PASS | Четыре инструкции, PDA `PaymentCase`, депозит и возврат по 1 000 000 лампортов. [Контракт](../programs/chaincase_cases/src/lib.rs) |
| Веб-интерфейс с кошельком и основными действиями | PASS | Ручной прогон владельца проекта с Phantom и подтверждённые Devnet-операции. [Payment Cases](../public/payment-cases.js) |
| Репозиторий с программой, интерфейсом, README, работающий запуск | PASS | Production-запуск с Node 22 прошёл. [Инструкция](../README.md#run-in-the-classroom) |
| В Git нет ключей и seed-фраз | PASS | Сканирование всех локальных refs. Два срабатывания отнесены к публичным адресам. [.gitignore](../.gitignore) |
| У каждого участника свои коммиты | NOT VERIFIED | Исходные коммиты `hotsouse` и коммиты Codex сохранены. Состав команды и вклады остальных участников не подтверждены. [Contributions](../README.md#contributions-and-verification) |

## Фактические проверки

- `npm test` — **62/62**, `npm run smoke` — **PASS**.
- Изолированный Chrome прошёл обновление страницы, закрытие браузера, перезапуск сервера, восстановление Investigations, Re-verify с подставным ответом API, импорт CSV и экспорт отчёта. В `20a7ff0` устаревшая вкладка больше не перезаписывает историю своим снимком. [Регрессионный тест](../tests/investigation-persistence.test.js)
- Production-запуск Node, release-сборка Anchor и сверка сгенерированного IDL — **PASS**. SHA-256 бинарника совпал с публичным Devnet. Docker отдельно не проверялся. Транзакционные тесты не запускались при финальном read-only аудите. Их предыдущий результат — **8/8** на локальном валидаторе. [Отчёт тестирования](WEEK14_TEST_REPORT.md)
- Владелец проекта вручную подтвердил Mainnet-проверку перевода **50 USDC** и расхождение внешних статусов, Devnet lookup, Evidence Report и сохранение Investigations. С нативным Phantom подтверждены подключение, баланс, Create Case и PDA, депозит **0.001 SOL**, Submit evidence с обновлением SHA-256, Finalize evidence, Close and refund, возврат и восстановление закрытого дела после обновления страницы и повторного подключения. Этот прогон подтверждён владельцем проекта отдельно от автоматизированного браузерного прогона.

## Подтверждённые транзакции Devnet

**Program ID** — [`6trMYLqv7JE3WrztBTpbjrzLQxtm8UFsk7eT5Fvg26tq`](https://explorer.solana.com/address/6trMYLqv7JE3WrztBTpbjrzLQxtm8UFsk7eT5Fvg26tq?cluster=devnet). Аудит подтвердил все шесть транзакций по публичному RPC с commitment `finalized`.

| Действие | Explorer | Слот |
|---|---|---:|
| Деплой | [Deploy](https://explorer.solana.com/tx/2SdV3NKdG9KdGbG5k6DLGQ1xG1hcuqQDLL735b7Q1K9y1KPjk2hoijh7oUMXLYuYLRvxqmN1BxYW4siqxfA7dPi4?cluster=devnet) | 526388755 |
| Исходный перевод | [Devnet transfer](https://explorer.solana.com/tx/37ugZfD8RFUH36owVBds3X47WLxkkTdj5K6Mb6NJhFKUYiNmT8VXcQLkjkquheC9RAXxbGePwfVnr7egANEKSYMw?cluster=devnet) | 526388845 |
| Создание дела и депозит | [create_case](https://explorer.solana.com/tx/4U6k3FnvRExLqTysbNBDEE4eoJ2M3qB4jfkLBNdcwnSeLJS4VYQUUzdkositpTr8QsEceXrpS8cYHzrX8Kh9hD84?cluster=devnet) | 526388858 |
| Обновление доказательства | [submit_evidence](https://explorer.solana.com/tx/UT6DRdpPry99aXPwLqRMVU6nrpSxtQ1VsH24xqJNdKTge3Pw9KC24aymmfwk1mF6fLWfRRmcD8ksBnMKGqzSQjH?cluster=devnet) | 526388870 |
| Финализация | [finalize_evidence](https://explorer.solana.com/tx/47ds1HCHdBPLLFaFQjgW8187ugB577uWjcR5pz9zP14M2e2AxCbzePL8kN9nRCrErt8P5dyvqM3tB9hGGaxfhngP?cluster=devnet) | 526388881 |
| Закрытие и возврат | [close_case](https://explorer.solana.com/tx/5gPDzazWApMAsku6M4TSggMapxd8TPA2vLvC6YAnK81XTpZFPoNwFjAuUiRtDteJJ6hY5fRD6uYggTfo3RFE8GUm?cluster=devnet) | 526388892 |

[Закрытый PDA](https://explorer.solana.com/address/Cs3AaCfVKXDbjGHZn7GuedAZGiFv8V86uLsRyG8TtE52?cluster=devnet) сохранил финальный хеш и 1 478 280 лампортов rent. Возврат составил 1 000 000 лампортов до комиссии в 5 000 лампортов. Эти подписи относятся к задокументированному браузерному прогону с тестовым подписантом. Отдельные подписи ручного прогона Phantom для отчёта не предоставлены. [Подробные балансы и метаданные](WEEK14_DEVNET_EVIDENCE.md)

## Материалы Week 15

- [Сценарий на 6 минут 30 секунд](WEEK15_DEMO_SCRIPT.md)
- [Архитектура и аккаунты](WEEK15_ARCHITECTURE.md)
- [Вопросы преподавателя](WEEK15_QA.md)

Подтверждение согласования, индивидуальные вклады, фактические репетиции и наличие резервного видео остаются за командой.
