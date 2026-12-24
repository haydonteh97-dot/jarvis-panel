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

## fund: 基本面 (preview, Dec 20, owner only)
Shown under 信心度 in the 市场分析 card. Every part is optional; a missing part shows "暂无数据".
```json
"fund": {
  "sum": {"bias": "BUY", "why": "美元走弱、收益率下跌，对黄金有利；美联储偏鸽；新闻偏空。留意周一 23:00 的美国 ISM。"},
  "cal": [{"ts": 1797778800, "c": "USD", "imp": "high", "title": "ISM Manufacturing PMI", "f": "48.6", "p": "48.2"}],
  "news": [{"ts": 1797700000, "title": "…", "src": "Reuters", "bias": "SELL", "why": "降息预期降温，压着金价"}],
  "cb": [{"c": "USD", "bank": "美联储", "rate": 3.75, "stance": "中性偏鸽"}, {"c": "JPY", "bank": "日本央行", "rate": 0.75, "stance": "偏鹰"}],
  "cb_note": "利率差对 USD 有利",
  "rel": [{"k": "DXY", "name": "美元指数", "dir": "down", "chg": "-0.18%"}, {"k": "US10Y", "name": "美债 10 年", "dir": "down", "chg": "4.12%"}, {"k": "OIL", "name": "原油", "dir": "up", "chg": "+0.40%"}, {"k": "NAS100", "name": "纳指", "dir": "up", "chg": "+0.30%"}],
  "rel_note": "美元走弱、收益率下跌，对黄金有利。"
}
```
- `sum.bias`: BUY / SELL / NEUTRAL (偏多 / 偏空 / 中性), relative to this symbol. When it is opposite to the technical `dir`, the page writes "技术面和基本面相反".
- `cal`: upcoming events for the symbol's currencies (FX pairs: both currencies; gold, silver, crypto, indices, oil: USD), soonest first, up to 4. `imp` "high" is marked red. Titles may be English (the page translates the common ones) or Chinese. If `cal` is missing the page uses the snapshot calendar filtered the same way.
- `news`: last 24 h, up to 3, each with `bias` BUY / SELL / NEUTRAL and a one-line `why`. If missing, the page lists snapshot news tagged with the symbol, with "暂无判断".
- `cb`: FX pairs send both banks (base first) so the page can show the rate difference; gold and crypto send the Fed only.
- `rel`: `dir` up / down / flat; `chg` is display text.
- Never send placeholder numbers; `"sample": true` is preview only and shows a "示例" tag.

## headline (optional, Dec 20 polish)
`"headline": "偏多，等回踩 4310 附近再看，FOMC 纪要公布前小心。"` — one sentence shown big at the top of the card ("AI CORE 结论"). If missing, the page writes it from `dir`, the nearest `sup`/`res` and the nearest high-impact `fund.cal` event in the next 4 days.
Card order now: 结论 (sentence + 技术面 / 基本面 / 信心度 + clash line) > 关键支撑 / 关键阻力 + 失效条件 > 依据 (9 timeframes + confidence reasons) > 基本面 (nearest high-impact event shown; 其他数据 / 新闻 / 央行和利率 / 关联市场 folded with one-line summaries) > 分析细节 (技术面, 市场状态, Base, Alternative, 风险; folded).

## pa: 价格行为 (Dec 20, owner only)
Block 6 of the 市场分析 card, after 分析细节. `"pa": {"sum": "2–3 句思路", "lines": ["…"], "avoid": ["区间中段"], "cycle": {...}, "ai": {...}, "setup": {...}, "count": {...}, "levels": [...], "mm": [...], "trig": {...}, "invalid": ...}` or `null`.
The page shows `sum` with the label "教育参考，不是交易建议" and folds `avoid` + `lines` under 详细分析. Missing or null: the block is hidden. All prices come from MT5 closed bars (jarvis_bot/pa.py); the 信心度 rules above are unchanged. Analysis only, never a signal.

## dash: AI CORE 仪表盘 (Dec 24, owner only)
The JARVIS tab now shows the owner's AI CORE answers (`/api/ask`) as a gauge card ("A 仪表盘"); members keep the old text answer (`aiAnswerOld`).
- Optional scores from the multi-agent layer, on the `/api/ask` reply or on `/api/analyze`: `"dash": {"tech": -30, "fund": -40, "cross": 20}` (each -100..100; `null` or `"UNKNOWN"` = no data). Optional `"total"` overrides the page's average.
- Without `dash`: 技术面 = ENGINE composite `(SC - 50) * 2`; 基本面 shows `fund.sum.bias` as a word (偏多 / 偏空 / 中性, "没有分数") or UNKNOWN; 跨市场 shows UNKNOWN. Words and UNKNOWN never count in the total.
- Gold band: |total| < 24 (the same line as SC 62 / 38) = WAIT. Outside it the badge says 偏多 / 偏空, never BUY / SELL.
- Scenarios use the nearest `res` / `sup` (from `/api/analyze`, else the snapshot levels): trigger = nearest level, SL = the opposite nearest level, TP = the next level. No levels when `dq` is not LIVE / MARKET_CLOSED.
- The Claude text is cleaned on the page: the "(claude，N 秒)" line, the "参考卡：" line and lines mentioning /ask are dropped, `**` removed; the whole text sits folded under "AI CORE 的完整回答". The one-line verdict is `view.why`, else the first sentence of the 小结 / 结论 part.
- Risk buttons 低 / 中 / 高 open the existing `/api/card?k=plan` card with that risk picked.
