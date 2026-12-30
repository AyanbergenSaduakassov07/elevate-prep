---
title: "elevate prep Load Testing Plan"
date: 2026-12-30
tags: [quality, performance, load-testing, k6, reliability]
---

# Load Testing Plan (250 / 500 / 1000 Candidates)

Concurrency, throughput, and zero-data-loss verification plan for **elevate** using **Grafana k6**. Neither the application server nor the `k6` binary is currently installed on branch `qa` (`which k6` returned `k6 not found`); every execution result is marked `UNKNOWN`.

## 1. Evidence Classification

### Verified Facts
- Grafana k6 supports closed-model VU executors (`ramping-vus`) for stateful user loops, open-model arrival-rate executors (`ramping-arrival-rate`, `constant-arrival-rate`) for throughput spikes independent of server response latency, tag-scoped `thresholds` (`http_req_duration`, `http_req_failed`, `dropped_iterations`), and `k6/http` request batching ([k6 Scenarios](https://grafana.com/docs/k6/latest/using-k6/scenarios/), [k6 Thresholds](https://grafana.com/docs/k6/latest/using-k6/thresholds/), [k6 HTTP API](https://grafana.com/docs/k6/latest/javascript-api/k6-http/)).
- In k6 open-model arrival-rate scenarios, iteration functions must omit `sleep()` so the executor controls request pacing accurately ([k6 Arrival-Rate Docs](https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/ramping-arrival-rate/)).
- Cardiff-like mock attempts contain 30 Mathematics MCQs, 33 Critical Thinking MCQs, and 1 open-ended item (64 items total) with server-authoritative deadlines and scoring ([DIRECTIVE.md](../product/DIRECTIVE.md), Section 9).

### Assumptions & Unverified Dependencies
- **Exam pacing (ASSUMPTION):** Active candidates spend ~90-120 minutes in an exam, trigger one debounced answer autosave every ~45 seconds, and emit one lightweight timer/session heartbeat every ~60 seconds.
- **Traffic shape (ASSUMPTION):** Mock cohorts exhibit two sharp thundering-herd spikes: a **Start Bell Spike** (80% of cohort starts within 60 seconds) and a **Deadline Auto-Submit Storm** (40% of cohort submits or auto-finalizes within the final 15 seconds).
- **Hosting topology (UNVERIFIED):** Production compute sizing, PostgreSQL CPU/RAM tier, PgBouncer pool limits, and Kazakhstan vs. regional data-center RTT remain `UNVERIFIED` until infrastructure architecture lands.

### Recommendations
- Test against a production-mirrored staging environment over TLS with identical PostgreSQL connection pooling, indexes, and rate-limiter settings (whitelisting load-generator IPs or using distinct per-VU student credentials so per-user rate limits remain active).
- Pair every k6 run with post-run SQL invariants so passing latency never masks dropped answers or duplicate XP grants.

## 2. Candidate Cohort Workload Model

| Metric / Traffic Phase | 250 Candidates | 500 Candidates | 1000 Candidates | Basis (Assumption) |
| :--- | :--- | :--- | :--- | :--- |
| Concurrent active exam sessions | `250` VUs | `500` VUs | `1000` VUs | Simultaneous live attempts |
| Start-bell burst (60s window, 80% cohort) | `3.3` avg / `12` peak RPS | `6.7` avg / `25` peak RPS | `13.3` avg / `50` peak RPS | Auth check + `POST /attempts` + item bundle |
| Steady-state autosave (`1 write / 45s / VU`) | `5.6` write RPS | `11.1` write RPS | `22.2` write RPS | `PATCH /api/attempts/:id/answers` |
| Steady-state clock/lease heartbeat (`1 / 60s`) | `4.2` read RPS | `8.3` read RPS | `16.7` read RPS | `GET /api/attempts/:id/heartbeat` |
| Combined steady-state + dashboard browse | `~14` RPS | `~28` RPS | `~55` RPS | Exam traffic + 25% background learners |
| Deadline storm (final 15s, 40% cohort) | `6.7` avg / `20` peak tx/s | `13.3` avg / `40` peak tx/s | `26.7` avg / `80` peak tx/s | `POST /api/attempts/:id/submit` (atomic score + XP) |
| Total answer writes per 90-min cohort | `~16,000` writes | `~32,000` writes | `~64,000` writes | ~64 items answered + revisions per student |

## 3. Service-Level Objectives & Pass/Fail Gates (Recommended)

| Endpoint Tag | p(95) Latency | p(99) Latency | Max Error Rate | Integrity Gate |
| :--- | :--- | :--- | :--- | :--- |
| `endpoint:start_attempt` | `< 500 ms` | `< 1200 ms` | `< 0.5%` | 100% pinned to immutable `exam_version_id` |
| `endpoint:autosave` | `< 250 ms` | `< 600 ms` | `< 0.1%` | **0** acknowledged writes lost or overwritten by lower `clientRevision` |
| `endpoint:heartbeat` | `< 150 ms` | `< 400 ms` | `< 0.1%` | Accurate `serverNow` and `expiresAt` returned |
| `endpoint:submit_attempt` | `< 800 ms` | `< 2000 ms` | `< 0.1%` | **0** duplicate submissions, **0** duplicate XP ledger rows |
| `dropped_iterations` (k6) | `count == 0` | `count == 0` | `0` | Load generator maintained full arrival rate |

## 4. Reference k6 Script Blueprint

Save into the test runner repository once API routes stabilize (`CANDIDATES=250|500|1000 BASE_URL=https://staging.elevate.kz k6 run exam-cohort.k6.js`):

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

const CANDIDATES = Number(__ENV.CANDIDATES || 250);
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const EXAM_ID = __ENV.EXAM_ID || 'synthetic-cardiff-mock-v1';
const STORM_RPS = Math.max(7, Math.ceil((CANDIDATES * 0.4) / 15));

export const options = {
  scenarios: {
    cohort_exam_session: {
      executor: 'ramping-vus',
      exec: 'runCandidateLifecycle',
      startVUs: 0,
      stages: [
        { duration: '1m', target: CANDIDATES }, // Start-bell ramp
        { duration: '15m', target: CANDIDATES }, // Sustained autosave & tool usage
        { duration: '1m', target: 0 },
      ],
    },
    deadline_submit_storm: {
      executor: 'ramping-arrival-rate',
      exec: 'runDeadlineSubmit',
      startTime: '16m',
      startRate: 2,
      timeUnit: '1s',
      preAllocatedVUs: Math.min(CANDIDATES, 200),
      maxVUs: CANDIDATES,
      stages: [
        { duration: '10s', target: STORM_RPS * 2 }, // Final-seconds auto-submit spike
        { duration: '10s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.001'],
    dropped_iterations: ['count==0'],
    'http_req_duration{endpoint:start_attempt}': ['p(95)<500', 'p(99)<1200'],
    'http_req_duration{endpoint:autosave}': ['p(95)<250', 'p(99)<600'],
    'http_req_duration{endpoint:heartbeat}': ['p(95)<150', 'p(99)<400'],
    'http_req_duration{endpoint:submit_attempt}': ['p(95)<800', 'p(99)<2000'],
  },
};

export function runCandidateLifecycle() {
  const token = `${__ENV.TEST_TOKEN_PREFIX || 'synthetic-vu'}-${__VU}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  const startRes = http.post(
    `${BASE_URL}/api/exams/${EXAM_ID}/attempts`,
    JSON.stringify({ mode: 'strict_timed' }),
    { headers: { ...headers, 'Idempotency-Key': `start-${__VU}-${__ITER}` }, tags: { endpoint: 'start_attempt' } },
  );
  if (!check(startRes, { 'attempt started (200/201)': (r) => r.status === 200 || r.status === 201 })) return;

  const attemptId = startRes.json('attemptId');
  for (let rev = 1; rev <= 12; rev++) {
    sleep(15 + Math.random() * 10); // Compressed think-time (~20s avg for CI speed)
    const qIndex = ((__VU + rev) % 63) + 1;
    const saveRes = http.patch(
      `${BASE_URL}/api/attempts/${attemptId}/answers`,
      JSON.stringify({ questionOrdinal: qIndex, selectedOption: ['A', 'B', 'C', 'D'][rev % 4], clientRevision: rev }),
      { headers: { ...headers, 'Idempotency-Key': `save-${attemptId}-${qIndex}-${rev}` }, tags: { endpoint: 'autosave' } },
    );
    check(saveRes, { 'autosave accepted': (r) => r.status === 200 });

    if (rev % 3 === 0) {
      const hb = http.get(`${BASE_URL}/api/attempts/${attemptId}/heartbeat`, { headers, tags: { endpoint: 'heartbeat' } });
      check(hb, { 'heartbeat ok': (r) => r.status === 200 });
    }
  }
}

export function runDeadlineSubmit() {
  // Open-model executor: no sleep() inside arrival-rate iterations
  const vuSlot = (__ITER % CANDIDATES) + 1;
  const token = `${__ENV.TEST_TOKEN_PREFIX || 'synthetic-storm'}-${vuSlot}`;
  const res = http.post(
    `${BASE_URL}/api/attempts/preseeded-${vuSlot}/submit`,
    JSON.stringify({ reason: 'timer_expired' }),
    {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'Idempotency-Key': `sub-${vuSlot}` },
      tags: { endpoint: 'submit_attempt' },
    },
  );
  check(res, { 'idempotent submit 200': (r) => r.status === 200 });
}
```

## 5. Post-Run Database & Infrastructure Verification

Every load run fails regardless of HTTP latency if any post-run SQL or telemetry invariant fails:

1. **Zero duplicate active/submitted attempts:** `SELECT user_id, exam_id, COUNT(*) FROM attempts WHERE batch_tag = $1 GROUP BY 1, 2 HAVING COUNT(*) > 1` returns `0` rows.
2. **Monotonic revision integrity:** Zero rows where stored `client_revision` is lower than the highest `200 OK` revision logged by the k6 summary artifact.
3. **Single XP/achievement ledger grant per attempt:** `SELECT attempt_id, COUNT(*) FROM xp_ledger GROUP BY 1 HAVING COUNT(*) > 1` returns `0` rows.
4. **PostgreSQL saturation guardrails:** Connection pool wait time `p(99) < 25ms`, active DB CPU `< 75%` at 1000 candidates, zero deadlocks (`pg_stat_database.deadlocks` delta `== 0`), and Node/Bun heap growth `< 10%` after GC post-rampdown.

## 6. Execution Matrix & Current Status

| Scenario ID | Target Cohort | Duration | Command | Status |
| :--- | :--- | :--- | :--- | :--- |
| `LOAD-250` | 250 concurrent candidates + 100-submit storm | 18 min | `CANDIDATES=250 k6 run exam-cohort.k6.js` | `UNKNOWN` |
| `LOAD-500` | 500 concurrent candidates + 200-submit storm | 18 min | `CANDIDATES=500 k6 run exam-cohort.k6.js` | `UNKNOWN` |
| `LOAD-1000` | 1000 concurrent candidates + 400-submit storm | 18 min | `CANDIDATES=1000 k6 run exam-cohort.k6.js` | `UNKNOWN` |
| `LOAD-SOAK` | 500 concurrent candidates full 120-min mock duration | 130 min | `CANDIDATES=500 SOAK=1 k6 run exam-cohort.k6.js` | `UNKNOWN` |
| `LOAD-CHAOS` | 500 candidates during forced 5s DB primary failover | 18 min | `CANDIDATES=500 k6 run` + staging DB failover trigger | `UNKNOWN` |

Related: [TEST-PLAN.md](TEST-PLAN.md), [QA-AND-SECURITY-PLAN.md](QA-AND-SECURITY-PLAN.md), [ACCESSIBILITY.md](ACCESSIBILITY.md), [DIRECTIVE.md](../product/DIRECTIVE.md)
