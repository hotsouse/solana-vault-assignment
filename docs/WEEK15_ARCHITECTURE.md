# ChainCase — архитектура и аккаунты

```mermaid
flowchart LR
  User["Пользователь"]
  subgraph UI["Браузер · интерфейс ChainCase"]
    Investigations["Investigations · сверка и отчёт"]
    Local["localStorage · история расследований"]
    Cases["Payment Cases · инструкции из IDL"]
    Phantom["Phantom · подпись владельца"]
  end
  subgraph Node["Сервер Node.js"]
    Verify["POST /api/verify"]
    Config["GET /api/payment-cases · Program ID"]
  end
  Mainnet["Solana Mainnet RPC · чтение"]
  Devnet["Solana Devnet RPC"]
  Program["Anchor · chaincase_cases"]
  Case["PDA PaymentCase"]
  User --> Investigations
  User --> Cases
  Investigations <--> Local
  Investigations --> Verify
  Cases -->|Поиск исходной транзакции| Verify
  Verify --> Mainnet
  Verify -->|Чтение| Devnet
  Config --> Cases
  Cases <-->|Подписание| Phantom
  Cases <-->|Отправка, подтверждение, чтение дел| Devnet
  Devnet --> Program
  Program -->|Владеет и обновляет| Case
```

```mermaid
flowchart LR
  Wallet["Кошелёк владельца · signer"]
  Program["Anchor · контроль доступа и состояния"]
  System["System Program · CPI при создании"]
  PDA["PaymentCase PDA · данные, rent, депозит"]
  Wallet -->|Подпись create / submit / finalize / close| Program
  Program -->|Создание аккаунта и перевод| System
  System -->|Rent и депозит из средств владельца| PDA
  Program -->|Читает и меняет состояние| PDA
  PDA -->|Точный депозит при close| Wallet
```

| Аккаунт | Роль |
|---|---|
| Кошелёк владельца | Подписывает действия, оплачивает начальный rent и комиссии, получает возврат. |
| `chaincase_cases` | Исполняемая Anchor-программа Devnet. Проверяет авторизацию и переходы состояния. |
| `PaymentCase` PDA | 163 байта с дискриминатором Anchor. Seeds — UTF-8 `payment_case`, 32 байта публичного ключа владельца, 16 байт идентификатора дела. Хранит owner, ID, два хеша, сеть источника, статус, сумму, временные метки и bump. |
| System Program | Участвует в инициализации и переводе депозита. Возврат выполняет программа-владелец PDA. |

Исходный хеш коммитит сеть и подпись транзакции. Хеш файла вычисляется на клиенте и передаётся отдельно. `Open` допускает обновление и финализацию. `Open` и `Finalized` допускают однократное закрытие с возвратом. Закрытый PDA остаётся доступен для чтения.

[Контракт](../programs/chaincase_cases/src/lib.rs) · [IDL](../public/cases-idl.json) · [Клиент Solana](../public/cases-client.js) · [Сервер и конфигурация](../server/index.js) · [RPC-верификация](../server/rpc.js)
