# Подтверждения в Solana Devnet

Ссылки относятся к уже выполненному браузерному прогону с совместимым тестовым подписантом. Финальный аудит 26 ноября 2026 года подтвердил транзакции read-only запросами при `finalized`. Владелец проекта отдельно подтвердил сценарий с нативным Phantom. Подписи этого ручного прогона в материалы не предоставлены.

- Program ID — [`6trMYLqv7JE3WrztBTpbjrzLQxtm8UFsk7eT5Fvg26tq`](https://explorer.solana.com/address/6trMYLqv7JE3WrztBTpbjrzLQxtm8UFsk7eT5Fvg26tq?cluster=devnet)
- ProgramData — [`91rvgo1WgWtjRJPKjnU893f3V8JgE1rKaDTrgmAGxj6b`](https://explorer.solana.com/address/91rvgo1WgWtjRJPKjnU893f3V8JgE1rKaDTrgmAGxj6b?cluster=devnet)
- Закрытый PaymentCase PDA — [`Cs3AaCfVKXDbjGHZn7GuedAZGiFv8V86uLsRyG8TtE52`](https://explorer.solana.com/address/Cs3AaCfVKXDbjGHZn7GuedAZGiFv8V86uLsRyG8TtE52?cluster=devnet)

## Транзакции

| Действие | Explorer | Слот |
|---|---|---:|
| Деплой | [Deploy](https://explorer.solana.com/tx/2SdV3NKdG9KdGbG5k6DLGQ1xG1hcuqQDLL735b7Q1K9y1KPjk2hoijh7oUMXLYuYLRvxqmN1BxYW4siqxfA7dPi4?cluster=devnet) | 526388755 |
| Исходный перевод | [Devnet transfer](https://explorer.solana.com/tx/37ugZfD8RFUH36owVBds3X47WLxkkTdj5K6Mb6NJhFKUYiNmT8VXcQLkjkquheC9RAXxbGePwfVnr7egANEKSYMw?cluster=devnet) | 526388845 |
| Создание дела и депозит | [create_case](https://explorer.solana.com/tx/4U6k3FnvRExLqTysbNBDEE4eoJ2M3qB4jfkLBNdcwnSeLJS4VYQUUzdkositpTr8QsEceXrpS8cYHzrX8Kh9hD84?cluster=devnet) | 526388858 |
| Обновление доказательства | [submit_evidence](https://explorer.solana.com/tx/UT6DRdpPry99aXPwLqRMVU6nrpSxtQ1VsH24xqJNdKTge3Pw9KC24aymmfwk1mF6fLWfRRmcD8ksBnMKGqzSQjH?cluster=devnet) | 526388870 |
| Финализация | [finalize_evidence](https://explorer.solana.com/tx/47ds1HCHdBPLLFaFQjgW8187ugB577uWjcR5pz9zP14M2e2AxCbzePL8kN9nRCrErt8P5dyvqM3tB9hGGaxfhngP?cluster=devnet) | 526388881 |
| Закрытие и возврат | [close_case](https://explorer.solana.com/tx/5gPDzazWApMAsku6M4TSggMapxd8TPA2vLvC6YAnK81XTpZFPoNwFjAuUiRtDteJJ6hY5fRD6uYggTfo3RFE8GUm?cluster=devnet) | 526388892 |

При создании баланс PDA вырос до **2 478 280 лампортов**. Из них **1 000 000 лампортов** — депозит, **1 478 280** — rent. При закрытии PDA вернул депозит полностью. Кошелёк получил **995 000 лампортов** после комиссии в **5 000**. PDA сохранил статус `Closed / refunded`, rent и финальный SHA-256 `6ac20a41fc7471a11b166fe4d5a446c74f8279f8004b1677b6883414a3b181cf`.

[Полные балансы и метаданные](../WEEK14_DEVNET_EVIDENCE.md)
