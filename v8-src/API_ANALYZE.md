# A 市场分析: what the panel needs from the VPS

The panel preview now has a "市场分析" card at the top of each symbol's 行情 detail page. It reads one of these, in order:
1. `m.ana` inside the snapshot (if the VPS prefers to push it), or
2. `GET /api/analyze?sym=XAUUSD` (same headers as the other panel calls: X-Jarvis-Token, X-Tg-Init). The page calls it once when the detail page opens and caches it for 60 s per symbol. Timeout 30 s.

## Response (success)
```json
{
  "ok": true,
  "sid": "J-MHHDNKLVMM",
  "sym": "BTCUSD",
  "dq": "LIVE",
  "ts": 1797651000,
  "dir": "BUY",
  "dir_why": "M5 震荡、H1 多、H4 震荡",
  "tech": "H1 EMA 20 / 50 / 100 多头排列，价格在 EMA 20 上方；RSI 58，MACD 柱子在零上。",
  "regime": "趋势偏弱（ADX 22），H1 ATR 约 759 点。",
  "sup": [{"v": 87070, "why": "S1"}, {"v": 86420, "why": "昨天最低"}],
  "res": [{"v": 88448, "why": "R1"}, {"v": 88968, "why": "昨天最高"}],
  "base": "守住 87070 后回踩企稳，再往 88448 推进。",
  "alt": "跌破 87070，回到 86420 再看。",
  "invalid": "H1 收盘跌破 87070。",
  "risk": "周末流动性薄，容易急拉急跌。",
  "concl": "偏多，但不追高，等回踩支撑再看。",
  "sig": "A 市场分析，不是信号"
}
```
- `dir`: "BUY" (偏多), "SELL" (偏空) or "NONE" (不明确).
- `sup` / `res`: nearest first; up to 3 shown. Plain numbers are also accepted.
- Any text field may be left out; the page skips that row.
- Prices must come from MT5 data only (same anti-fabrication rule as /api/shot).

## Failure
`{"ok": false}` or any error/timeout: the card says "市场分析暂时用不了，稍后再试", the rest of the page stays.

## Data status (from the snapshot, `m.dq`)
- LIVE: full card.
- MARKET_CLOSED: full card with the label "非实时 收盘回顾".
- STALE / DISCONNECTED / DATA_GAP / UNKNOWN: the page does not call /api/analyze, shows no analysis and no prices (list row shows "—" + status, detail page shows only the status card). The VPS should also refuse /api/analyze for these with `{"ok": false, "code": "dq"}`.

## Other snapshot fields now used
- `snap.sid`: shown under the 行情 heading and in each analysis card footer.
- `srv.sid` on /api/shot results: shown in the screenshot result footer.
- `m.key.sup[i].v` / `m.key.res[i].v`: used for 截图分析 risk plans (nearest level on the right side of price) and for the 接近支撑 / 接近阻力 / 刚突破 tags; the page falls back to its own levels when missing.

## Owner-only (for now)
- Non-owners: `{"ok": false, "code": "owner_only"}`. The page then hides the 市场分析 card completely (no error message).
- The page also never calls /api/analyze when the snapshot says `role: "member"`, and members keep the old detail page for STALE/DISCONNECTED symbols (no new status card). The list row still shows "—" instead of a price for those symbols, for everyone.

## tfs (added Dec 19, owner only)
`"tfs": {"M1": "多", "M5": "多", "M15": "多", "M30": "多", "H1": "多", "H4": "震荡", "D1": "空", "W1": "空", "MN": "震荡"}` shown as one row of 9 cells under the direction. Also accepted: `[["M1","多"], ...]` or `[{"tf":"M1","s":"多"}, ...]`. Missing or empty: the row is hidden.

## 信心度 (preview, Dec 20, owner only)
Shown under the 9-timeframe row instead of a hit rate. The page works it out itself from `tfs`, `sup`/`res`, `dir` and the H1 candles; the VPS may send its own as `"conf": {"lvl": "高|中|低", "why": ["…", "…"]}` and the page uses that instead. Hidden when neither `tfs` nor `conf` is present.
Rules (0–5 points):
1. Timeframes on the same side as `dir`: M5, H1, H4 all agree and D1/W1 not against = 2; H1 and H4 agree, or at least 5 of 9 agree = 1; else 0.
2. Room to the level in the way (BUY: nearest resistance, SELL: nearest support), in H1 ATR(14): ≥1.5 = 2; 0.7–1.5 = 1; <0.7 = 0.
3. Volatility: H1 ATR(14) vs its median over the last ~100 H1 bars: 0.7–1.4× = 1 (波动正常); above or below = 0.
Total ≥4 = 高 (only if rule 1 scored 2), 2–3 = 中, ≤1 = 低. `dir` NONE = 低 with the reason. No percentages, no sample counts.
