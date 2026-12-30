# Kazakhstan Payments, Personal-Data Law, and Hosting Research

**Project:** `elevate` (independent preparation platform for the Cardiff University Kazakhstan entrance test; unaffiliated with Cardiff University).
**Baseline date:** December 2026. Every factual claim below cites a primary source URL or is marked `UNVERIFIED`.

---

## 1. Kaspi Merchant Payment Options (Verified Facts vs Constraints)

- **No open self-serve web checkout API:** Kaspi does not publish an unrestricted self-serve REST checkout API for third-party SaaS websites. Under Clauses 3.4 and 3.9 of the 2026 Kaspi Pay Accession Agreement, automated dynamic QR/link generation and information-system integration require a bilateral **Technical Protocol** agreed electronically with Kaspi ([Kaspi Pay 2026 Agreement](https://guide.kaspi.kz/cdn/content/pay/documents/dogovor-na-okazanie-uslug-kaspi-pay-2026.pdf)); the Technical Protocol specification and approval thresholds are not publicly published (`UNVERIFIED`).
- **Kaspi Magazin API is not a SaaS payment gateway:** The documented REST API at `https://kaspi.kz/shop/api/v2/orders` manages physical marketplace orders (`PICKUP`, `DELIVERY`, `KASPI_DELIVERY`, waybills, IMEI) inside Kaspi's retail marketplace, not standalone web digital-service checkouts ([Kaspi Shop API Guide](https://guide.kaspi.kz/partner/ru/shop/api/orders/q3201)).
- **Kaspi Pay Remote Payment ("Удалённая оплата"):** Official merchant feature supporting (a) sending an invoice to a customer's phone number via Mobile POS or Smart POS, and (b) generating a payment link for a website or social media via Mobile POS only ([Kaspi Guide q1861](https://guide.kaspi.kz/partner/ru/pos/payments/general/q1861), [Kaspi Guide q1863](https://guide.kaspi.kz/partner/ru/pos/payments/remote/q1863)). Without a bilateral Technical Protocol, invoicing and confirmation are operator-driven rather than webhook-automated.
- **In-app "Платежи на Kaspi.kz" biller catalog:** Registered Kazakhstan `ИП` or `ТОО` partners of Kaspi Pay may apply to list in the Kaspi.kz Payments catalog; a Kaspi manager reviews applications within 5 working days ([Kaspi Guide q4389](https://guide.kaspi.kz/partner/ru/payments/distributor/connection/q4389), [Kaspi Guide q2385](https://guide.kaspi.kz/partner/ru/payments/distributor/connection/q2385)). The published commission for **private educational courses** (`Частные образовательные курсы`) is **0.95%** ([Kaspi Guide q1461](https://guide.kaspi.kz/partner/ru/payments/providers/payments/q1461)). Exact biller protocol docs require an approved partner application (`UNVERIFIED`).
- **Interbank Unified QR ("Единый QR" / МСМП):** Effective **19 July 2026** under National Bank of RK (NBK) Board Resolution No. 43 of 29.04.2026, Kazakhstan's Interbank Mobile Payment System—operated by the National Payment Corporation (`https://cabinet.npck.kz`)—mandates interoperable QR payments across retail banks ([Adilet V2600038623](https://adilet.zan.kz/rus/docs/V2600038623), [NBK Release 19951](https://nationalbank.kz/ru/news/informacionnye-soobshcheniya/19951)). Kaspi.kz officially joined Единый QR, enabling Kaspi.kz app users to pay QR codes of any participating Kazakh bank at 0 ₸ buyer fee, with merchant interbank QR fees capped by regulation at no more than card acquiring fees ([Kaspi Guide q18033](https://guide.kaspi.kz/client/ru/qr/conditions/q18033), [Kaspi Guide q19265](https://guide.kaspi.kz/client/ru/qr/shopping/general/q19265), [NBK Commentary 19973](https://nationalbank.kz/ru/news/informacionnye-soobshcheniya/19973)). Whether a specific e-commerce gateway's *online web QR* already settles cross-bank Kaspi.kz app scans with instant webhooks (versus physical POS QR only) is `UNVERIFIED` pending live merchant sandbox testing.
- **Kaspi Pay tariffs (updated 01.10.2026):** Connection 0 ₸; account fee 0 ₸ first month, then **1,950 ₸/month**; Kaspi Gold via Kaspi QR, card, Apple Pay, or Google Pay **0.95%**; other banks' cards and Единый QR **1.30%** for educational centers (`Учебные центры`) and **1.35%** standard; KZT transfers to any RK bank 0 ₸ ([Kaspi Pay](https://business.kaspi.kz/pay/), [Kaspi Pay Tariff PDF](https://guide.kaspi.kz/cdn/content/pay/product/documents/Kaspi-Pay/tarifniy-plan-Kaspi-Pay.pdf)).

---

## 2. Approved Payment Alternatives in Kazakhstan

Under Kazakhstan's Law "On Payments and Payment Systems", processors must be licensed RK second-tier banks or NBK-registered payment organizations ([NBK Payment Organizations Registry, 13.03.2026](https://nationalbank.kz/file/download/121876), [NBK E-Money Registry, 18.12.2026](https://nationalbank.kz/ru/news/sistemy-elektronnyh-deneg-kazahstana)).

| Provider & Regulatory Status | Supported Online Methods | Published Tariffs (KZT) | API, Webhooks & Fiscalization |
| :--- | :--- | :--- | :--- |
| **Halyk Bank ePay** (`АО «Народный Банк Казахстана»`, licensed bank; [halykbank.kz](https://halykbank.kz/business/payment/epay)) | Visa, Mastercard, AmEx, Apple Pay, Google Pay, Halyk QR (`QR через API`), saved cards, payment links ([epayment.kz/docs](https://epayment.kz/docs)) | Halyk QR **0.9%**, Halyk cards **2.5%**, other bank cards **3.0%**, AmEx **4.0%**, setup **0 ₸** ([halykbank.kz](https://halykbank.kz/business/payment/epay)) | Hosted page, widget, REST API, 1-step (SMS) & 2-step (DMS), API status/refunds, built-in automatic OFD online fiscalization ([epayment.kz/docs](https://epayment.kz/docs)) |
| **Freedom Pay** (`ТОО «Freedom Pay»`, NBK Reg. `02-23-153`, BIN `180640014026`; [NBK Registry](https://nationalbank.kz/file/download/121876)) | Visa, Mastercard, Apple Pay, Google Pay, QR payments, payment links, invoices ([freedompay.kz](https://freedompay.kz/)) | **Freedom Pay Light:** **3.5%** (min 25 ₸), setup **0 ₸** ([freedompay.kz](https://freedompay.kz/)). Standard/custom volume MDR is quote-based (`UNVERIFIED`) | **Merchant API** (hosted page/frame, no merchant PCI DSS required), signed callbacks, test mode, bundled **ReKassa** online KKM ([docs.freedompay.kz](https://docs.freedompay.kz/), [Public Offer](https://freedompay.kz/public_offer_msb)) |
| **OneVision** (`ТОО «OneVision»`, NBK Reg. `02-21-099`) & **Tarlan Payments** (NBK Reg. `02-18-041`; [NBK Registry](https://nationalbank.kz/file/download/121876)) | Visa, Mastercard, UnionPay, AmEx, JCB ([OneVision Agreement](https://onevision.kz/ru/agreement)) | Set individually per application (`UNVERIFIED`); OneVision min settlement payout threshold **10,000 ₸** ([OneVision Agreement](https://onevision.kz/ru/agreement)) | Hosted checkout, transit-account settlement net of commission, automated transaction registers ([OneVision Agreement](https://onevision.kz/ru/agreement)) |
| **CloudPayments KZ** (RK-resident acquiring service; [cloudpayments.kz](https://cloudpayments.kz/faq)) | Visa, Mastercard, Apple Pay, Google Pay, payment links/QR ([cloudpayments.kz/faq-kz](https://cloudpayments.kz/faq-kz)) | Setup **0 ₸**; transaction MDR set individually by turnover (`UNVERIFIED`) ([cloudpayments.kz/faq-kz](https://cloudpayments.kz/faq-kz)) | In-page widget, 1-step/2-step flows, online-KKM receipt modules, 24/7 account manager ([cloudpayments.kz/faq](https://cloudpayments.kz/faq)) |

---

## 3. Onboarding Prerequisites, Fiscalization, Refunds & Reconciliation

### Onboarding prerequisites & fiscalization
1. **Kazakhstan legal entity & bank account:** All surveyed gateways require a Kazakhstan-registered `ИП` (Individual Entrepreneur) or `ТОО` (LLP) and a KZT corporate bank account; foreign/individual-without-IP onboarding is rejected ([Freedom Pay FAQ](https://freedompay.kz/largebusiness/faq), [CloudPayments FAQ](https://cloudpayments.kz/faq), [Kaspi Pay](https://business.kaspi.kz/pay/)). Kaspi Pay requires age 18+ and 1 business day after `ИП` registration for state registry sync ([Kaspi Pay](https://business.kaspi.kz/pay/)).
2. **KYC package & lead time:** For `ИП`—director ID, `ИП` registration certificate, KYC questionnaire, accession form; for `ТОО`—add Charter (`Устав`) and director appointment resolution/order (EDS/`ЭЦП` accepted). Freedom Pay onboarding averages **1–2 weeks** including website compliance review and sandbox testing ([Freedom Pay FAQ](https://freedompay.kz/largebusiness/faq)).
3. **Website compliance:** Working HTTPS site displaying KZT prices, service descriptions, public offer (`публичная оферта`), refund/cancellation policy, and legal entity BIN/IIN and contacts ([Freedom Pay FAQ](https://freedompay.kz/largebusiness/faq)).
4. **Mandatory online fiscalization (Онлайн-ККМ / ОФД):** Kazakhstan law requires issuing an electronic fiscal receipt to OFD for card and QR payments ([Halyk Acquiring](https://halykbank.kz/business/payments)). Supported paths: **Kaspi Касса** for Kaspi Pay transactions ([Kaspi Kassa Guide](https://guide.kaspi.kz/partner/ru/cashier/payments)), Halyk ePay's built-in OFD auto-receipts ([Halyk ePay](https://halykbank.kz/business/payment/epay)), or **ReKassa** via Freedom Pay ([Freedom Pay Offer](https://freedompay.kz/public_offer_msb)). Client-specific OKED selection and VAT exemption eligibility for non-degree exam prep are `UNVERIFIED` pending client accountant confirmation.

### Refunds
- **Kaspi Pay / Kaspi Касса:** Refund window is **1 year** for Kaspi QR purchases and **90 days** for bank-card purchases; a fiscal cancellation receipt is automatically transmitted to tax authorities and the buyer's Kaspi.kz app ([Kaspi Guide q3830](https://guide.kaspi.kz/partner/ru/cashier/refund/q3830), [Kaspi Guide q2489](https://guide.kaspi.kz/partner/ru/cashier/refund/q2489)). Kaspi deducts refund amounts from current/future merchant payouts (or requires next-day reimbursement) and credits back its processing fee the next working day, except where the refund stems from merchant breach or customer complaint ([Kaspi Pay 2026 Agreement cl. 3.10](https://guide.kaspi.kz/cdn/content/pay/documents/dogovor-na-okazanie-uslug-kaspi-pay-2026.pdf)).
- **Halyk ePay & Aggregators:** Full and partial refunds are supported manually via `https://epay.homebank.kz/` or programmatically via REST API (`Возврат/частичный возврат`); the merchant system must verify that the transaction transitions to `Возвращен` and alert operators on API errors ([ePay Docs](https://epayment.kz/docs), [ePay Process Scheme](https://epayment.kz/docs/process-scheme)). Aggregators frequently retain the original acquiring MDR fee on customer refunds (verified in [Airba Pay Agreement cl. 5.9](https://airbapay.kz/wp-content/uploads/2026/10/%D0%94%D0%BE%D0%B3%D0%BE%D0%B2%D0%BE%D1%80-%D0%BF%D1%80%D0%B8%D1%81%D0%BE%D0%B5%D0%B4%D0%B8%D0%BD%D0%B5%D0%BD%D0%B8%D1%8F-%D0%90irbapay.pdf); exact ePay/Freedom Pay fee-retention terms on refunds are `UNVERIFIED` without merchant contract annexes). Card issuer crediting times depend on the cardholder's bank (`UNVERIFIED`, typically several business days).

### Reconciliation
- **Kaspi Pay:** Net funds credit to the Kaspi Pay account online immediately per sale; bank statements show two daily/period aggregates (gross sales vs withheld commission), reconciled in Kaspi Pay web portal by matching statement net delta against the detailed Sales Report (`Отчет по продажам`, Excel/PDF) or 1C statement export ([Kaspi Pay](https://business.kaspi.kz/pay/), [Kaspi Guide q1992](https://guide.kaspi.kz/partner/ru/account/information_statement/q1992), [Kaspi Guide q2207](https://guide.kaspi.kz/partner/ru/app/returns/q2207)).
- **ePay / Freedom Pay:** Three-layer reconciliation: (1) signed server webhook on payment completion, (2) scheduled server-side status polling (`Запрос операций по оплатам списком`) for stuck `pending` orders, and (3) daily settlement register (`Реестр`) matching gross KZT orders, MDR deductions, refunds, and bank payout batches ([ePay Docs](https://epayment.kz/docs), [Docs Freedom Pay](https://docs.freedompay.kz/)).

---

## 4. `PaymentProvider` Interface and `MockPaymentProvider` Design

*(Engineering specification aligned with `DIRECTIVE.md` §7; no card PAN/CVV ever touches `elevate` servers.)*

```ts
export type ProductKind = "single_mock" | "mock_bundle" | "premium_access";
export type OrderStatus = "pending" | "paid" | "failed" | "expired" | "refunded";

export interface CheckoutInput {
  orderId: string;           // UUID; sent as provider invoiceId / pg_order_id
  userId: string;
  amountKzt: number;         // Integer KZT (tiyn-free whole tenge for exam packages)
  description: string;
  returnUrl: string;         // UI polling route ONLY; never grants entitlement
  idempotencyKey: string;
}

export interface CheckoutSession {
  provider: "epay" | "freedompay" | "kaspi_manual" | "mock";
  providerPaymentId: string;
  redirectUrl: string;       // Hosted payment page or QR payment URL
  expiresAtIso: string;
}

export interface WebhookEvent {
  providerEventId: string;   // Unique key for duplicate-callback deduplication
  orderId: string;
  providerPaymentId: string;
  type: "payment.succeeded" | "payment.failed" | "payment.refunded";
  amountKzt: number;
  rawPayload: string;
}

export interface PaymentProvider {
  readonly name: CheckoutSession["provider"];
  initiateCheckout(input: CheckoutInput): Promise<CheckoutSession>;
  verifyAndParseWebhook(headers: Record<string, string>, rawBody: string): Promise<WebhookEvent>;
  getPaymentStatus(providerPaymentId: string): Promise<{ status: OrderStatus; amountKzt: number }>;
  refundPayment(input: { providerPaymentId: string; amountKzt: number; reason: string }): Promise<{ refundId: string; status: "succeeded" | "pending" }>;
}
```

- **Entitlement & Security Invariants:**
  1. **Kill-switch & prod guard:** `PAYMENTS_ENABLED=false` by default. Boot fails hard if `NODE_ENV === "production"` and `PAYMENT_PROVIDER === "mock"`, or if real provider HMAC/OAuth secrets, legal sign-off flag, and webhook secret are absent.
  2. **Idempotent webhook & polling confirmation:** `payment_events` enforces `UNIQUE (provider, provider_event_id)`. On `payment.succeeded`, a single serializable/row-locked PostgreSQL transaction verifies `order.amount_kzt === event.amountKzt`, transitions `orders.status` from `pending -> paid` (no-op if already `paid`), inserts `entitlements` (exam credits or active window), and appends an immutable `payment_audit_logs` row.
  3. **`MockPaymentProvider` (local dev & CI):** Redirects to `/dev/mock-checkout?orderId=...` supporting deterministic buttons/API triggers (`approve`, `decline`, `expire`, `replay_duplicate_webhook`, `partial_mismatch`, `refund`). Dispatches real HTTP `POST` webhooks signed with local `MOCK_WEBHOOK_SECRET` so E2E tests exercise the exact signature verification, deduplication, reconciliation job, and admin refund code paths used in production.

---

## 5. Kazakhstan Personal-Data Law (Law No. 94-V & Civil Code)

Primary statute: **Law of the Republic of Kazakhstan dated 21 May 2013 No. 94-V "On Personal Data and Their Protection"** ([Adilet Z1300000094](https://adilet.zan.kz/rus/docs/Z1300000094), [English Adilet](https://adilet.zan.kz/eng/docs/Z1300000094)). Amendments effective **25 August 2026** introduced processing notification rules (Art. 10-1) and operator size tiers (Art. 25-1) ([kzprivacy.org Consent](https://kzprivacy.org/en/notes/consent/)).

- **Localisation (Hard In-Country Database Mandate):** Under **Article 12(2)** of Law No. 94-V, owners, operators, and third parties must store personal data in a database and/or digital object located **on the territory of the Republic of Kazakhstan** ([Adilet Z1300000094](https://adilet.zan.kz/rus/docs/Z1300000094)). Order No. 566/НҚ of 19.09.2024 (effective 08.01.2025, adding Clause 9 to Order No. 179/НҚ) specifies that electronic personal data must reside in an electronic database **in a server room or data center located on RK territory** ([Adilet V2400035101](https://adilet.zan.kz/rus/docs/V2400035101)).
- **Consent as Primary Ground & Mandatory Fields:** Unlike GDPR, Kazakhstan lacks general "contract performance" or "legitimate interest" grounds; consent is required except under closed statutory exceptions in Art. 9 ([kzprivacy.org No-Consent](https://kzprivacy.org/en/notes/processing-without-consent/)). Under **Article 8(1) & 8(4)**, verifiable consent must contain: (1) operator name and BIN/IIN, (2) subject full name, (3) consent term, (4) third-party transfer disclosure, (5) cross-border transfer disclosure, (6) public-source dissemination disclosure, (7) list of collected data, and (8) additional operator terms ([Adilet Z1300000094](https://adilet.zan.kz/rus/docs/Z1300000094)).
- **Statutory Deadlines:** Breach notification to the authorized body (КСИБ) within **1 working day** of detection ([Order No. 179/НҚ cl. 23, Adilet V2300032810](https://adilet.zan.kz/rus/docs/V2300032810)); subject request replies within **3 working days** ([Order No. 395/НҚ para 16, Adilet V2000021498](https://adilet.zan.kz/rus/docs/V2000021498)); stop processing upon withdrawal within **15 working days**, unless an unfulfilled obligation or statutory retention applies ([Law No. 94-V Art. 8(2), 8(7)](https://adilet.zan.kz/rus/docs/Z1300000094)).
- **Minors (Target Applicant Cohort ~16–18):**
  - Law No. 94-V Arts. 7(1) and 8(1) state that consent is given by "the subject or their legal representative" (`законный представитель`) without specifying an online consent age below 18 ([Adilet Z1300000094](https://adilet.zan.kz/rus/docs/Z1300000094), [kzprivacy.org Consent](https://kzprivacy.org/en/notes/consent/)). Whether an unemancipated 14–17-year-old may give standalone digital-service data consent without a parent/guardian is unsettled in RK legislation (`UNVERIFIED` regulatory interpretation — [kzprivacy.org Consent](https://kzprivacy.org/en/notes/consent/)).
  - Under the **Civil Code of RK (General Part)**: full civil capacity arises at **18** (Art. 17); minors **under 14** (`малолетние`) act solely through legal representatives save small everyday transactions (Art. 23); minors **aged 14–18** enter contracts **with legal-representative consent**, except they may independently spend their own earnings, **scholarship (`стипендия`)**, or other income and execute minor everyday transactions (Art. 22(1)–(2)) ([Adilet K940001000_](https://adilet.zan.kz/rus/docs/K940001000_)).
  - **Architecture safeguard:** Collect date of birth at signup; block `<14` self-signup; for ages `14–17`, require parent/legal-guardian consent acceptance (recording guardian full name, contact, timestamp, IP, and OTP confirmation) before storing profile data or enabling checkout.
- **Cross-Border Transfer:** Under **Article 16(1)–(3)** and **Article 7(6)** (plus Order No. 395/НҚ para 4-5 as amended 17.09.2026), transferring personal data abroad is permitted to states ensuring protection, or to non-adequate states **with explicit consent of the subject or legal representative** ([Adilet Z1300000094](https://adilet.zan.kz/rus/docs/Z1300000094), [Adilet V2000021498](https://adilet.zan.kz/rus/docs/V2000021498)). Because Kazakhstan **publishes no official whitelist of adequate countries**, operators must collect explicit cross-border transfer consent whenever foreign services (transactional email, error tracking, CDN) receive personal data ([kzprivacy.org Cross-Border](https://kzprivacy.org/en/topics/cross-border-transfers/)). Cross-border consent **never** waives Article 12(2) primary database residency inside Kazakhstan. Analytics/research exports must be irreversibly depersonalized under Article 17 ([Adilet Z1300000094](https://adilet.zan.kz/rus/docs/Z1300000094)).

---

## 6. Kazakhstan Hosting Providers Comparison

*Workload context (`DIRECTIVE.md` §8):* 500–1,000 students, with bursts of **250–1,000 concurrent exam-takers** requiring low-latency autosave writes and zero data loss inside a Kazakhstan data center.

| Provider & KZ DC Location | Reference Compute Price (KZT/mo) | Managed PostgreSQL (DBaaS) | Backups & Security | Operational Assessment & Source |
| :--- | :--- | :--- | :--- | :--- |
| **Servercore Kazakhstan** (Almaty Tier III DC) | `2 vCPU / 8 GB`: **14,604 ₸**; `4 vCPU / 16 GB`: **28,788 ₸** (+ payg NVMe ~67–92 ₸/GB & IP ~1,345–1,446 ₸; 3 TB egress incl.) | **Yes** (PG 12–16, pay-as-you-go hourly, 2+ node HA cluster w/ **99.98% SLA**) | Free auto full + incremental **PITR** DB backups; DDoS protection; **PCI DSS 3.2.1, ISO 27001** | **Strongest DBaaS/ops balance:** Terraform/API automation, PITR for exam integrity, Tier III Almaty latency ([Servercore PG](https://servercore.kz/services/cloud-databases/cloud-databases-postgresql/), [Servercore VPS](https://servercore.com/ru/services/hosting-vps/)) |
| **Yandex Cloud Kazakhstan** (`ТОО «Облачные Сервисы Казахстан»`, Karaganda DC) | `2×100% vCPU / 2 GB`: **15,884 ₸** (`8.70 ₸`/vCPU-h, `2.33 ₸`/GB-RAM-h, incl. VAT; 100 GB/mo free egress) | **Yes** (`s3-c2-m8` 2 vCPU/8 GB: ~**40,343 ₸**/host + disk; 3-host HA + 100 GB HDD: **128,984 ₸**, incl. VAT) | Auto PG backups free up to cluster disk quota; snapshots ~`25.9 ₸`/GB/mo; 1 KZ zone | **Most mature cloud platform:** Rich managed services & instance groups, single KZ AZ in Karaganda, highest HA DB cost ([YC Geo](https://yandex.cloud/ru-kz/docs/overview/concepts/geo-scope), [YC Compute](https://yandex.cloud/ru-kz/docs/compute/pricing), [YC PG](https://yandex.cloud/ru-kz/docs/managed-postgresql/pricing)) |
| **PS Cloud Services (`ps.kz`)** (Almaty & Astana DCs) | VPS `Basic-3` (4 shared vCPU/4 GB/80 GB): **13,950 ₸**; `Basic-4` (4 shared/8 GB/160 GB): **27,750 ₸**; IaaS: `5,440 ₸`/CPU + `1,450 ₸`/GB RAM (incl. VAT) | **Yes** (Managed PostgreSQL in Almaty & Astana; exact DBaaS markup `UNVERIFIED` publicly) | VPS includes 2 daily + 2 weekly local backups; **PCI DSS 4.0.1** certified | **Best multi-city KZ footprint:** Almaty + Astana DCs enable in-country off-site DR backups; avoid shared-CPU `Basic` plans for 1,000-user exam bursts—use dedicated PS Cloud IaaS ([PS Tariffs](https://www.ps.kz/ru/news/new-tariff-2025), [PS VPS](https://www.ps.kz/ru/hosting/vps), [PS DBaaS](https://www.ps.kz/ru/hosting/dbaas), [Old PS Specs](https://old.ps.kz/hosting/vps/)) |
| **Hoster.kz** (Kazakhstan DC; HQ Karaganda) | `Cloud 2-4-100` (2 vCPU/4 GB/100 GB NVMe): **9,600 ₸**; `Cloud 4-8-200`: **23,040 ₸**; `Cloud 8-16-200`: **36,480 ₸** | **No** (self-managed Linux VPS only) | Paid admin add-on (`15,000 ₸/hr` overage); backup SLA details `UNVERIFIED` on pricing page | **Low-cost raw NVMe compute:** Good price/NVMe ratio, but high DBA burden for PG HA/PITR during high-stakes exams ([Hoster.kz VPS](https://www.hoster.kz/cloud/vps/)) |
| **SmartCloud.kz** (JSC Kazteleport DC, Kazakhstan) & **GoHost.kz** | SmartCloud `4-8-160` SSD: **23,200 ₸** (`8-16-160`: **34,800 ₸**); GoHost `4 vCPU/8 GB/50 GB NVMe`: **21,100 ₸** | **No** (Proxmox / KVM unmanaged VMs) | GoHost includes free weekly weekend VM backup; Kazteleport local DC | **Not recommended for primary exam DB:** SmartCloud caps port at **40 Mbit/s** (burst bottleneck risk); GoHost weekly backup RPO is too coarse ([SmartCloud VDS](https://smartcloud.kz/ru/cloud-services/vds/), [GoHost VPS](https://gohost.kz/cloud-vps.php)) |

---

## Decisions recommended

1. **Dual-track Kazakhstan checkout behind `PaymentProvider`:** Adopt **Halyk Bank ePay** (0.9% Halyk QR, 2.5–3.0% cards, built-in OFD fiscalization, full REST payment/status/refund API) or **Freedom Pay Merchant API** (1–2 week onboarding, Visa/MC/Apple Pay/Google Pay/QR + ReKassa) as the automated primary web gateway, so Kaspi.kz users can pay immediately via **Единый QR** or Kaspi Gold card while cardholders of all banks get instant server-confirmed entitlements.
2. **Open Kaspi Pay + Kaspi Касса in parallel:** Register the client's `ИП`/`ТОО` in Kaspi Pay (0 ₸ setup, 1,950 ₸/mo, 0.95% Kaspi Gold) and submit an application for **"Платежи на Kaspi.kz"** (`Частные образовательные курсы`, 0.95%) and bilateral Technical Protocol access; keep manual Kaspi Remote Payment disabled in automated self-serve checkout unless an admin-verified invoice workflow is explicitly needed.
3. **Ship `MockPaymentProvider` first with hard production lock:** Implement `PaymentProvider` + `MockPaymentProvider` with HMAC-signed local webhooks, `(provider, provider_event_id)` deduplication, and `PAYMENTS_ENABLED=false` until merchant credentials, fiscalization, and legal terms are signed off.
4. **Host primary stack in Kazakhstan with Managed PostgreSQL + PITR + second-city KZ backups:** Deploy TanStack Start + Managed PostgreSQL (2-node HA + PITR) on **Servercore Almaty** (or **Yandex Cloud KZ Karaganda**), and replicate nightly encrypted `pg_dump`/WAL archives to S3 object storage in a second Kazakhstan city (**PS Cloud Astana/Almaty**) to satisfy Law No. 94-V Art. 12(2) and Order No. 566/НҚ while protecting against single-DC failure.
5. **Enforce minor-safe Art. 8(4) consent & minimise cross-border PII:** Gate `<18` registrations on verifiable parent/legal-guardian consent covering all 8 items of Art. 8(4) plus explicit Art. 16(3)(1) cross-border consent for any non-KZ transactional email provider; self-host telemetry/error logs in KZ (or strip PII under Art. 17).

---

## Open questions

1. **Client legal entity & tax regime:** Is the client operating as an `ИП` or `ТОО`, which bank holds its primary KZT settlement account (Halyk, Kaspi, or Freedom), and which OKED / VAT / simplified-tax regime applies to its fiscal receipts?
2. **Live Единый QR web-checkout verification:** In Halyk ePay and Freedom Pay sandboxes/live terminals, does their web dynamic-QR checkout trigger immediate server-to-server webhook confirmation when paid from the **Kaspi.kz** mobile app via Единый QR?
3. **Kaspi bilateral Technical Protocol eligibility:** Once the client's Kaspi Pay account is active, will Kaspi grant direct API/Technical Protocol access or "Платежи на Kaspi.kz" biller integration at `elevate`'s projected 500–1,000 student volume?
4. **Legal sign-off on guardian consent proof (`<18` students):** Does client legal counsel approve parent SMS-OTP + parent-as-payer checkout acceptance as sufficient "verifiable confirmation" under Law No. 94-V Art. 8(1) and Civil Code Art. 22, or is EDS/`ЭЦП` / 1414 state-service integration desired?
5. **Art. 10-1 processing notification & load test:** Which operator tier under Law No. 94-V Arts. 10-1 and 25-1 (effective 25.08.2026) applies to the client entity, and what exact CPU/connection-pool sizing on Servercore Almaty / PS Cloud passes the 1,000-concurrent-student autosave load test?
