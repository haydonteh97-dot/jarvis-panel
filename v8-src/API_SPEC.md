# AI CORE panel v8 — what the VPS needs to add

Built from `jarvis-panel/v5/index.html` (the live /app6 page) plus the approved preview changes.
Everything the old /v5 page used still works the same way: the snapshot in the link (`#d=`),
`?api=<tunnel>` + `/api/boot` with the `X-Tg-Init` header, `/api/snap`, `/api/ask`, voice, votes.

## Already works with today's data (no backend change)

| Feature | Uses |
|---|---|
| 行情 row tags (接近支撑 / 接近阻力 / 刚突破 / 刚跌破) | `mkts[].lv` (pivot, prev_day …, `atr_d1`) and `mkts[].bars.M5` |
| 行情 detail page (K 线, EMA, 关键位, 评分) | same data the old 分析 tab used |
| 周末休市 card + 本周回顾 | `cal[]` (`ts`, `imp`, `a`, `f`, `title`) |
| Calendar titles in Chinese | client-side table of ForexFactory names |
| 截图分析 levels, risk cards, 详细分析 | the recognised symbol's `bars` (M5 / M15 / H1 / H4 / D1, 150+ bars for EMA 150) and `lv` from the snapshot. If the link version left bars out, the page calls `/api/snap?x=1` once. |

Please check: does `/api/snap?x=1` include `bars` for M15 as well as M5/H1/H4/D1? If M15 is missing the page falls back to M5/H1.

## New endpoint: `POST /api/shot`

Reads a chart screenshot and says what it shows. The page computes entry/stop/TP1 itself from MT5 data
unless the server sends its own levels.

Request
- Headers: `X-Jarvis-Token: <D.api.t>`, `X-Tg-Init: <Telegram initData>` (same check as `/api/ask`), `Content-Type: image/jpeg` (or the original type, e.g. `image/heic`, when the phone could not convert it).
- Body: the raw image bytes. The page shrinks to max 1600 px on the long side, JPEG 0.85. Allow up to ~10 MB.
- Owner and members both allowed, no daily limit (boss, Dec 19). Timeout on the page: 90 s.

Response 200, JSON — success
```json
{
  "ok": true,
  "sym": "XAUUSD",          // must match a symbol in snapshot mkts[].sym (display name)
  "tf": "H1",               // one of M5, M15, H1, H4, D1
  "dir": "BUY",             // BUY or SELL; omit to use ENGINE's side / score
  "why": "截图是 XAUUSD 1 小时图，回踩前高后企稳。",   // optional, one short Chinese sentence
  "seen": ["EMA 20", "EMA 50", "成交量"],            // optional, indicators drawn on the screenshot
  "plan": {                 // optional; anything left out uses the page's own numbers
    "sup": 4315.7, "res": 4322.2,
    "l": {"entry": 4316.9, "stop": 4310.0, "tp": 4327.1},
    "m": {"zone": [4317.3, 4318.0], "entry": 4317.6, "stop": 4310.0, "tp": 4329.0},
    "h": {"entry": 4318.4, "stop": 4310.0, "tp": 4330.9}
  }
}
```
Rules the page already follows: RR 1:1.5, TP1 only; low = wait for support, medium = entry zone (recommended), high = market now.

Response — cannot read the picture
```json
{"ok": false, "code": "unreadable"}
```
Page shows "这张图我看不清".

Any other failure (`ok:false` with another code, HTTP error, timeout, no credit, model down) → page shows
"截图分析暂时停用，稍后再试。". To switch the feature off on purpose, put `"ui": {"shot": false}` in the snapshot.

Words members see: never "Claude" or "API". Do not send prices, account data or the image anywhere except the vision model call.
