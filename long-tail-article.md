<!--
INSTRUKSI (jangan ikut dipublish):
1. Publish artikel di bawah ini di Medium (judul = baris # pertama, subtitle = baris miring di bawahnya).
2. Setelah publish, copy link artikel Medium.
3. Submit link itu di: https://faint-thicket-5vqq.here.now/write/
   - Pakai email yang SAMA dengan registrasi/submission Long Tail CoinGecko.
   - Deadline: 23 Des 2026 07:59 WITA.
   - Artikel jangan dihapus — wajib tetap live sampai 30 Jun 2027.
   - Pemenang diumumkan 12 Jan 2027, diemail untuk minta alamat wallet, dibayar USDC jaringan Ethereum.
-->

# I Built an Agent That Ignores Most Solana Pools on Purpose

*PoolWatch Agent: scanning the long tail with CoinGecko and GeckoTerminal data, scoring risk in the open, and deciding IGNORE, WATCH, or ALERT — without ever touching a wallet.*

Every day, hundreds of new pools appear on Solana. Most of them will be dead within days: liquidity pulled, volume gone, a chart that flatlines into nothing. The hard part is not finding new pools — any feed can do that. The hard part is deciding, quickly and honestly, which ones are even worth a second look.

That is the problem I built **PoolWatch Agent** for, as my AI Agents track entry in the CoinGecko Long Tail Hackathon. It is a small autonomous agent with one job: work the Solana long tail so a human doesn't have to stare at it. It scans the newest and trending Solana pools, scores each one's health with transparent rules, decides **IGNORE / WATCH / ALERT**, and writes an evidence brief for everything it flags. It never trades, never signs, and never touches a wallet. It monitors and explains; a human decides.

You can run it in the browser at [yasmeera.github.io/poolwatch-agent](https://yasmeera.github.io/poolwatch-agent/), or in a terminal with `npm run agent -- --live`. The code is open at [github.com/yasmeera/poolwatch-agent](https://github.com/yasmeera/poolwatch-agent).

## The agent loop

PoolWatch is not a dashboard you read. It runs a work loop and reports back:

1. **Scan.** It pulls the newest and trending Solana pools from GeckoTerminal — CoinGecko's onchain DEX product — and SOL price context from the CoinGecko API. Every API call is logged live in the console as a tool call, so you can see exactly what the agent asked for and when.
2. **Score.** Six measured factors per pool, published weights, log scales, no black box.
3. **Decide.** ALERT only when health is at least 75, liquidity is at least $10k, and there are at least 25 unique buyers. WATCH starts at health 40. Everything else is IGNORE.
4. **Report.** A decision log with a one-sentence numeric reason per pool, an evidence brief for each flagged pool, and an exportable watchlist in JSON or text.

In the bundled snapshot cycle, the agent scanned 79 pools and decided 16 ALERT, 22 WATCH, and 41 IGNORE. That ratio is the design working as intended: most new pools *should* be ignored. An agent that alerts on everything is just a noisy feed with extra steps.

## Scoring in the open

I deliberately did not hide the judgment inside a model. The health score runs from 0 to 100, and every factor's raw input, weight, and point contribution is shown in the brief:

- **Liquidity reserve (30 points)** — log scale, from $100 for zero to $100k for full marks. Thin pools trap exits, so this carries the most weight.
- **Volume / liquidity turnover (20)** — rewards genuine trading in a 0.2×–3× sweet spot, then decays when churn dwarfs the reserve. This is the wash-trading guard: a pool trading 50× its own liquidity is not healthy, it's suspicious.
- **Transactions (15)** and **unique buyers (15)** — both log-scaled. Breadth beats one whale; 500 unique buyers earn full marks, one buyer earns none.
- **Pool age (10)** — survival credit that grows with age, capped at seven days. A pool that is still alive after a week has passed a test most launches fail.
- **Venue (10)** — established DEX venues earn more credit than fresh launchpads.

Risk flags are raised separately from the score: liquidity under $1k, zero volume, turnover above 10× the reserve, fewer than 10 transactions, fewer than 5 unique buyers, sells more than double buys, or a pool under one hour old. And when an input is missing — unique buyers not reported, for example — it is marked `n/a` and the weights renormalize over the factors that are present, instead of silently treating missing data as zero.

The scoring is verified by tests on synthetic pools with known outcomes: a dead pool scores 5.3 (venue credit only) and is ignored; a healthy pool scores exactly the hand-calculated 94.3 and alerts; a 50×-turnover wash pool is penalized and flagged. If the math ever drifts, the tests catch it.

## How the CoinGecko API fits

CoinGecko data is the agent's only market-data source, which kept the design honest — one source of truth, no stitching together inconsistent feeds.

GeckoTerminal supplies every pool the agent scans: reserve liquidity, 24h volume, transaction counts, unique buyers, venue, and creation time across Pump.fun, PumpSwap, Raydium, Meteora, Orca, and other Solana venues. The CoinGecko API supplies SOL price and 24h change as market context for every cycle, because a pool's numbers mean something different when SOL itself is moving.

With a Demo or Pro API key in `.env`, onchain calls route through the CoinGecko API `/onchain` endpoints, which share the same data model. Keyless public mode works out of the box, and a bundled snapshot acts as fallback so the agent always completes a cycle even under rate limits. That fallback mattered more than I expected: an agent that dies on a rate limit mid-scan teaches its user to stop trusting it.

One architectural choice I'm glad I made: the web console and the CLI share the exact same agent core (`public/agent-core.js`). The agent a judge sees in the UI is byte-for-byte the agent that runs in a terminal. Zero dependencies, Node 18 or newer.

## What the agent refuses to claim

The most important part of each evidence brief might be the section listing what the agent *cannot* verify. Public pool data has no holder distribution, no mint or freeze authority status, and no LP lock or burn information. A pool can score 90 and still be one unlocked LP away from zero. So every brief says so plainly, and links out to the pool on GeckoTerminal and the pool account on Solscan so a human can check before trusting anything.

The health score is a heuristic over public metrics, not financial advice and not a safety guarantee. A high score means "comparatively healthy for a new pool" — nothing more. Writing that limitation into the product, instead of burying it, was a deliberate choice. In the long tail, false confidence is more dangerous than no signal at all.

## Lessons from building three long-tail tools

PoolWatch was one of three projects I submitted to the hackathon, and they ended up teaching me the same lesson from three angles. **Launchpad Survival** (Analytics) sampled Solana pools from GeckoTerminal's `new_pools` feed and venue listings to draw a survival curve — how long launches actually live — and forced me to confront survivorship bias head-on: older cohorts only include pools still visible on listings, so the right side of the curve is an upper bound, and the page says so. **TrueExit** (Trading) answers "what would you actually get if you sold?" by solving the constant-product formula exactly, showing how price impact quietly eats the chart price in thin pools.

Across all three, the pattern was consistent: the data is plentiful, but the honest interpretation is the product. Log scales instead of linear ones, because liquidity spans orders of magnitude. Renormalizing instead of zero-filling missing data. Publishing weights and venue-trust judgments in the code where anyone can audit or change them. Naming the bias in the chart instead of letting a clean curve imply false precision.

If I extend PoolWatch next, it will be in that same direction: track how its ALERT and WATCH decisions age over the following days, and publish the hit rate — including the misses. An agent that grades its own past decisions in public is one you can actually calibrate trust against.

The long tail will keep producing hundreds of new pools a day, and most of them will still deserve to be ignored. The win is not finding the one winner. It's having an agent that does the ignoring for you, shows its work, and only taps you on the shoulder when the numbers genuinely earn it.

---

*Built for the CoinGecko Long Tail Hackathon. Live app: https://yasmeera.github.io/poolwatch-agent/ — Source: https://github.com/yasmeera/poolwatch-agent — Data: CoinGecko API + GeckoTerminal.*
