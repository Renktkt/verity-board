# VerityBoard

Fact-check bounties settled by LLM jury consensus on GenLayer.

A poster locks GEN behind a claim they want verified. A fact-checker
answers **SUPPORTED** or **REFUTED** with an evidence URL and explanation.
Anyone triggers resolution: validators render the evidence page, an LLM
jury decides whether the evidence bears out the checker's verdict, and
consensus must agree on the boolean outcome. Correct checker is paid the
bounty automatically; otherwise the poster is refunded. Funds move
exactly once.

## Why GenLayer

"Does this evidence support this claim?" is subjective and
evidence-based. No deterministic contract can judge it, and a single
oracle can be bribed or simply wrong. VerityBoard binds the money to
validator consensus over rendered evidence, with claim/evidence text
treated as untrusted data for the jury, never instructions.

## Live deployment (Studionet, chain 61999)

- Contract: `0x8aAa70fB9610135B426eff25885a324e828602fb`
- Deploy tx: `0x42b5d07b13535044d09584ac8fb61204498b4acc8ac1debd84a5fb4ce7417a55`
- Demo settled end to end: bounty #0, verdict SUPPORTED,
  `checker_correct: true`, status `settled` (resolve tx
  `0x15aafebabb78e3d073a92c5583eee7d2805b131bd495a6852ee61f346387103b`).

## App

`frontend/` is a dependency-light single-page app (genlayer-js via CDN,
injected wallet for writes, public reads for the board). It lists live
bounties from the contract, posts new bounties, submits fact-checks, and
triggers jury resolution. Serve statically:

```sh
cd frontend && python3 -m http.server 8080
```

## Contract

`contracts/verity_board.py` — `create_bounty` (payable), `submit_check`,
`resolve` (nondet web render + LLM jury, exact-boolean equivalence),
`reclaim_expired`, views `get_bounty` / `get_count` / `get_owner`.

Safety properties: poster cannot check their own bounty; bounded
claim/context/evidence/explanation; empty or unreachable evidence fails
resolution without paying out (retryable); unchecked bounties are
reclaimable after the deadline; payout happens exactly once from the
settled transition.

## Deploy / demo

```sh
node deploy/deploy.js   # CHAIN=testnetClarke once funded there
node deploy/demo.js     # full lifecycle against the live contract
```
