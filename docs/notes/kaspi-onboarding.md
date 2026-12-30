# Kaspi checkout: onboarding and adapter notes

Checked 2026-12-30. Extends `docs/research/payments-and-business.md` section 1 (tariffs, PSP alternatives); not repeated here.
No source = UNVERIFIED.

## Facts (official)

- Remote payment in Kaspi Pay: an invoice to the buyer's phone number (mobile POS or Smart POS), or a payment link to send or put on a site (mobile POS only). [q1861](https://guide.kaspi.kz/partner/ru/pos/payments/general/q1861)
- Invoice: staff type the number and amount; the seller sees the confirmation in the POS app. [q1863](https://guide.kaspi.kz/partner/ru/pos/payments/remote/q1863)
- The buyer has 24 hours, then the invoice is cancelled automatically. [q1888](https://guide.kaspi.kz/partner/ru/pos/payments/remote/q1888)
- The buyer pays in Kaspi.kz: Сообщения → Удаленная оплата → the invoice → Оплатить. [q15129](https://guide.kaspi.kz/client/ru/message/invoice/q15129)
- The payment link is generated in the app, one per sales point. The guide does not say it can carry an amount or order id. [q2019](https://guide.kaspi.kz/partner/ru/pos/payments/remote/q2019)

From the [Kaspi Pay agreement 2026](https://guide.kaspi.kz/cdn/content/pay/documents/dogovor-na-okazanie-uslug-kaspi-pay-2026.pdf):

- 3.4: one-time QR and/or dynamic link, "if technically possible"; inputs include partner id, cashier id, amount; limited lifetime.
- 3.9: connecting the partner's own system is possible only "if needed and technically possible", under a separately agreed Technical Protocol.
- 3.1: Kaspi sends online notices of credited payments by a protocol it chooses (or one agreed).
- 3.10-3.11: the return flow and its technical side are set in the Technical Protocol or another agreed document.

Catalog "Платежи на Kaspi.kz": a Kaspi Pay partner applies on kaspi.kz; a manager answers within 5 working days. The page names no API. [q4389](https://guide.kaspi.kz/partner/ru/payments/distributor/connection/q4389)

## App links

- `https://pay.kaspi.kz/.well-known/apple-app-site-association` (fetched 2026-12-30) registers `/pay/*` as an iOS universal link for the Kaspi.kz app (`kz.kaspi.mobile`).
  This proves such links open the app. It does **not** document how a merchant builds one.
- No official documentation of a deep link or custom URL scheme was found. Android App Links: not checked.
- Rule: open only the exact HTTPS URL that Kaspi returns or shows in Kaspi Pay. Never assemble one.

## Yandex Go / Eats

- Press report, not official: Yandex Go added Kaspi in Shymkent, Taraz, Kyzylorda, Turkestan and Kentau; after the ride the app redirects to Kaspi, where the user confirms. [finratings.kz, 2026-07-16](https://finratings.kz/news/15497-iandeks-go-zapustil-oplatu-cherez-kaspi/)
- So the reported model is confirm-each-time, not a silent saved-card charge.
- UNVERIFIED: the mechanism behind it (invoice, link or private partner API), the contract terms, and anything about Yandex Eats. No Yandex or Kaspi page describing it was found.

## One-tap / saved-payment charging

- **No offer to small merchants was found** in the guide or the agreement. This is a failed search, not a written refusal. Ask Kaspi.
- Kaspi has client autopay for some catalog billers ([example](https://guide.kaspi.kz/client/ru/pay/services/transport/q18796)); that is not a documented merchant charge API.
- Do not promise one-tap. "One button" means: one tap on our site, then confirm in Kaspi.

## Third-party "Kaspi APIs"

Resellers (ApiPay and similar) sell REST APIs that act through a Kaspi Pay cashier role. They are not Kaspi documentation; whether Kaspi permits this is UNVERIFIED. Do not use without written confirmation from Kaspi.

## Client must obtain

1. Kazakhstan ИП or ТОО with a KZT account, and a Kaspi Pay merchant account with a sales point.
2. The accepted Kaspi Pay agreement.
3. A separately agreed Technical Protocol (API access) for automated checkout: ask the Kaspi manager.
4. From that protocol: test environment, credentials, QR/link creation, notification format and authentication, status query, cancel and refund.
5. Fiscalisation (online cash register) and legal sign-off; see the research file.

## Questions for Kaspi

- Can a site with our volume get the Technical Protocol? Lead time and fees?
- Does the dynamic link open the Kaspi app on iOS and Android, and can it return the buyer to our site?
- How are notices signed and retried? Is there a status query?
- Is saved-payment or recurring charging available to us?
- Without a protocol, is manual invoicing acceptable for launch?

## KaspiProvider adapter: what the interface must support

| Need | Why |
| --- | --- |
| `create(order, amount, idempotencyKey)` returns payment id, `expiresAt`, and an action | Server prices the order |
| Action is one of: `link` (opaque HTTPS URL, also shown as QR on desktop) or `invoice` (buyer phone, pay inside Kaspi) | Which one we get is unknown |
| `getStatus(paymentId)` returns pending, paid, failed, expired, cancelled or refunded, plus amount | Confirmation if no usable notice exists |
| `handleNotice(headers, rawBody)`, optional | Format and authentication unknown |
| `cancel` and `refund`, optional, with a "manual" result | May be done only in the Kaspi app |
| Capability flags; no saved-charge method | Add one only if Kaspi offers it |

- Entitlement only after a server-side `paid` with matching amount. Returning from the Kaspi app proves nothing.
- The waiting screen polls our server. Expiry comes from the provider; do not hardcode 24 hours for links or QR.
- Late `paid` after our timeout must still grant or be flagged for refund.
- Until the protocol arrives: mock only, labelled test mode, and `KaspiProvider` refuses to start.
- Gap in `ui-lead` today: `orders.status` has no `expired`; add it or map expiry to `cancelled`.
