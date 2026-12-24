/* ===== v8 preview add-ons (2026-12-19) =====
   1) 截图分析: + next to the input box, steps, levels drawn on the screenshot, 低/中/高风险, six-part analysis
   2) 行情 rows: small tags (接近支撑 / 接近阻力 / 刚突破 / 刚跌破), worked out from the data
   3) 经济日历: weekend card with countdown to Monday 06:00 MYT + 本周回顾
   Runs before the main script, so only functions here; they use the main script's helpers at call time. */
"use strict";
var DEMO8 = false;
var LIVE8 = (typeof LIVE8_FLAG !== "undefined") && LIVE8_FLAG === true;   /* set by build.py --live */
var FILE8 = null;
const IC8 = {check: '<path d="M5 12.5l4.5 4.5L19 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', bell: '<path d="M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 004 0"/>', img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>'};
function i8(k) { return IC8[k] ? '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + IC8[k] + '</svg>' : ic(k); }

/* ---------- demo data (only when no real data came with the page) ---------- */
function demoD8() {
  let s = 20261219;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const now = Math.floor(Date.now() / 1000);
  const end = Math.floor(now / 300) * 300 - 300;
  const NAMES = ["H1趋势", "EMA9/21", "EMA50", "RSI", "MACD", "ADX", "Stoch", "布林"];
  const L = [
    // sym, zh, cls, digits, price, atr, drift (last bars), tag plan, buy, sell, adx, rsi
    ["XAUUSD", "黄金", "metal", 2, 4318.40, 38, .1, "sup", 6, 1, 31, 56],
    ["XAGUSD", "白银", "metal", 3, 66.420, 1.6, .05, "", 5, 2, 24, 54],
    ["EURUSD", "欧元美元", "fx", 5, 1.17420, .0068, -.4, "brkdn", 1, 6, 27, 38],
    ["GBPUSD", "英镑美元", "fx", 5, 1.33910, .0085, 0, "", 3, 3, 18, 49],
    ["USDJPY", "美元日元", "fx", 3, 155.820, 1.05, .05, "", 4, 3, 22, 55],
    ["AUDUSD", "澳元美元", "fx", 5, 0.66140, .0052, 0, "", 3, 4, 19, 47],
    ["USDCAD", "美元加元", "fx", 5, 1.38210, .0071, 0, "", 4, 3, 21, 52],
    ["AUDJPY", "澳元日元", "fx", 3, 103.060, .82, .45, "brkup", 7, 0, 33, 63],
    ["GBPJPY", "英镑日元", "fx", 3, 208.640, 1.45, .1, "", 5, 2, 26, 58],
    ["EURJPY", "欧元日元", "fx", 3, 182.950, 1.2, 0, "", 4, 3, 20, 51],
    ["BTCUSD", "比特币", "crypto", 0, 88240, 2600, -.05, "res", 1, 6, 29, 41],
    ["ETHUSD", "以太坊", "crypto", 1, 2984.5, 125, -.1, "", 2, 5, 23, 44],
    ["NAS100", "纳指 100", "index", 1, 25362.5, 320, .05, "", 5, 2, 24, 57],
    ["USOUSD", "美国原油", "energy", 2, 56.42, 1.35, -.05, "", 2, 4, 21, 45]
  ];
  const mkBars = (p, atr, step, n, drift, d) => {
    const v = atr / Math.sqrt(288 * 300 / step) * 1.2, xs = [p];
    for (let i = 1; i < n; i++) { const late = i < 14 ? drift : drift * .2; xs.push(xs[i - 1] - (late * v * 1.6) - (rnd() - .5) * v * 2); }
    xs.reverse();
    const r = x => +x.toFixed(d);
    return xs.map((c, i) => { const o = i ? xs[i - 1] : c + (rnd() - .5) * v, hi = Math.max(o, c) + rnd() * v * .7, lo = Math.min(o, c) - rnd() * v * .7;
      return [end - (n - 1 - i) * step, r(o), r(hi), r(lo), r(c)]; });
  };
  const mkts = L.map(([sym, zh, cls, d, p, atr, drift, plan, buy, sell, adx, rsi]) => {
    const NB = 220, bars = {M5: mkBars(p, atr, 300, NB, drift, d), M15: mkBars(p, atr, 900, NB, drift * .8, d), H1: mkBars(p, atr, 3600, NB, drift * .6, d), H4: mkBars(p, atr, 14400, NB, drift * .4, d), D1: mkBars(p, atr, 86400, NB, drift * .3, d)};
    const last = bars.M5[NB - 1][4], c12 = bars.M5.slice(-13, -1).map(b => b[4]), r = x => +x.toFixed(d);
    let S1 = last - .45 * atr, R1 = last + .5 * atr;
    if (plan === "sup") S1 = last - .07 * atr;
    if (plan === "res") R1 = last + .08 * atr;
    if (plan === "brkup") R1 = (Math.min(...c12) + last) / 2;
    if (plan === "brkdn") S1 = (Math.max(...c12) + last) / 2;
    const P = S1 + (R1 - S1) * .3;
    const lv = {pivot: {R2: r(R1 + .55 * atr), R1: r(R1), P: r(P), S1: r(S1), S2: r(S1 - .55 * atr)},
      prev_day: {high: r(R1 + .2 * atr), low: r(S1 - .25 * atr)}, atr_d1: r(atr), last_close: last};
    const bl = buy > sell ? "BULL" : buy < sell ? "BEAR" : "FLAT";
    const cb = NAMES.slice(0, buy), cs = NAMES.slice(8 - sell);
    const chg = +((drift * 1.1 + (rnd() - .5) * .3)).toFixed(2);
    return {sym, zh, cls, d, overall: buy > sell ? "多个周期向上，回踩关键位看承接" : buy < sell ? "多个周期向下，反弹到阻力看压力" : "方向不明，区间来回",
      bias: {M5: bl, H1: bl, H4: buy - sell >= 2 ? "BULL" : sell - buy >= 2 ? "BEAR" : "FLAT", D1: buy >= sell ? "BULL" : "BEAR"},
      rsi: {M5: rsi + 2, H1: rsi, H4: rsi - 3, D1: rsi - 5}, upd: "05:55", uts: end, chg, atrp: +(atr / p * 100).toFixed(3), lv, bars,
      heat: (() => { const o = {}; ["M5", "H1", "H4", "D1"].forEach((t, j) => { o[t] = [0, 1, 2, 3, 4, 5].map(k => { const x = (buy - sell) / 8 + (rnd() - .5) * .9 - j * .05; return x > .2 ? 1 : x < -.2 ? -1 : 0; }); }); return o; })(),
      eng: {buy, sell, reason: "", cb, cs, rsi, adx, side: buy >= 6 ? "BUY" : sell >= 6 ? "SELL" : null, n: 8, min: 6}};
  });
  const day = 86400, mon = (() => { const t = new Date((now + 8 * 3600) * 1000), dw = (t.getUTCDay() + 6) % 7; return Math.floor((now + 8 * 3600) / day) * day - dw * day - 8 * 3600; })();
  const ev = (dd, hh, mm, c, imp, title, a, fc, pv) => ({ts: mon + dd * day + hh * 3600 + mm * 60, c, imp, title, a, f: fc, p: pv});
  const cal = [
    ev(1, 21, 30, "USD", "high", "CPI y/y", "2.8%", "2.9%", "3.0%"),
    ev(1, 21, 30, "USD", "medium", "Core CPI m/m", "0.2%", "0.3%", "0.3%"),
    ev(2, 3, 0, "USD", "high", "Federal Funds Rate", "3.75%", "3.75%", "4.00%"),
    ev(2, 17, 30, "GBP", "high", "CPI y/y", "3.4%", "3.5%", "3.6%"),
    ev(3, 20, 0, "GBP", "high", "Official Bank Rate", "3.75%", "3.75%", "4.00%"),
    ev(3, 21, 30, "USD", "high", "Unemployment Claims", "221K", "225K", "230K"),
    ev(4, 11, 0, "JPY", "high", "BOJ Policy Rate", "0.75%", "0.75%", "0.50%"),
    ev(4, 21, 30, "USD", "high", "Core PCE Price Index m/m", "0.2%", "0.2%", "0.3%"),
    ev(4, 23, 0, "USD", "medium", "Existing Home Sales", "4.12M", "4.10M", "4.08M")
  ].filter(e => e.ts < now);
  const sg = (k, sym, side, out, oc, rr) => { const m = mkts.find(x => x.sym === sym), b = m.bars.M5[m.bars.M5.length - 1 - k * 9], e = b[4], a = m.lv.atr_d1 * .12;
    const sl = side === "BUY" ? e - a : e + a, tp = side === "BUY" ? e + a * 1.5 : e - a * 1.5;
    return {t: "", ts: b[0], sym, side, entry: e, sl: +sl.toFixed(m.d), tp: +tp.toFixed(m.d), d: m.d, out, oc, r: rr, why: m.overall, tp2: e + (tp - e) * 2, tp3: e + (tp - e) * 3, zone: [e - a * .3, e + a * .3]}; };
  const sigs = [sg(1, "XAUUSD", "BUY", "进行中", "OPEN", null), sg(2, "AUDJPY", "BUY", "TP1", "WIN", 1.5), sg(4, "EURUSD", "SELL", "TP1", "WIN", 1.5), sg(6, "BTCUSD", "SELL", "止损", "LOSS", -1)];
  const news = [
    {t: "", ts: now - 3600 * 9, src: "示例来源", reg: "global", title: "美联储会后：官员称明年降息步伐会放慢，美元周线收高", url: "", cat: "cb", tags: ["USD", "XAUUSD"], sum: "示例新闻，不是真实报道。"},
    {t: "", ts: now - 3600 * 14, src: "示例来源", reg: "asia", title: "日本央行加息后日元先涨后跌，日元交叉盘周五走强", url: "", cat: "cb", tags: ["AUDJPY", "GBPJPY"], sum: "示例新闻，不是真实报道。"},
    {t: "", ts: now - 3600 * 20, src: "示例来源", reg: "global", title: "比特币现货 ETF 本周净流出，价格在 9 万下方整理", url: "", cat: "mkt", tags: ["BTCUSD"], sum: "示例新闻，不是真实报道。"}
  ];
  const fmtT = ts => { try { return new Intl.DateTimeFormat("zh-CN", {timeZone: "Asia/Kuala_Lumpur", hour: "2-digit", minute: "2-digit", hour12: false}).format(new Date(ts * 1000)); } catch (e) { return ""; } };
  sigs.forEach(x => x.t = fmtT(x.ts)); news.forEach(x => x.t = fmtT(x.ts)); cal.forEach(x => x.t = fmtT(x.ts));
  demoJfi8(mkts, now);
  return {v: 2, sid: "J-" + (now * 7919 % 1e10).toString(36).toUpperCase().padStart(10, "M").slice(-10), gen: fmtT(now), ts: now, tz: "Asia/Kuala_Lumpur", online: true, name: "boss", acct: {type: "示例"}, mkts, sigs, cal, news,
    week: {signals: 4, wins: 2, losses: 1, open: 1, win_rate: .67, total_r: 2, pf: 3}, ui: {ask: false, shot: true},
    perf: {n: 24, wr: .54, avg: .31, tot: 7.5, dd: 3, curve: [0, 1.5, .5, -.5, 1, 2.5, 1.5, 3, 2, 3.5, 5, 4, 3, 4.5, 6, 5, 6.5, 5.5, 4.5, 6, 7.5, 6.5, 6, 7.5]}};
}

/* ---------- 2) market row tags ---------- */
function mtag8(m) {
  try {
    if (m.dq && m.dq !== "LIVE") return '<i class="kt8 q">' + esc(dqName8(m.dq)) + '</i>';
    const p = P(m); if (!num(p) || !m.lv) return "";
    const atr = num(m.lv.atr_d1) ? m.lv.atr_d1 : (num(m.atrp) ? p * m.atrp / 100 : null); if (!atr) return "";
    const kr = keyRows8(m), rows = kr.length ? kr : lvRows(m).filter(x => x[1] !== "轴心 P").map(x => x[0]); if (!rows.length) return "";
    const B = (m.bars && m.bars.M5) || [], past = B.slice(-13, -1).map(b => b[4]);
    for (const L of rows) {   /* closed on the other side within the last hour, now clearly through but not far */
      if (past.length && p > L + .02 * atr && p - L < .25 * atr && past.some(c => c < L - .03 * atr)) return '<i class="kt8 u">刚突破</i>';
      if (past.length && p < L - .02 * atr && L - p < .25 * atr && past.some(c => c > L + .03 * atr)) return '<i class="kt8 d">刚跌破</i>';
    }
    const sup = rows.filter(x => x < p), res = rows.filter(x => x > p);
    const s = sup.length ? Math.max(...sup) : null, r = res.length ? Math.min(...res) : null;
    if (s != null && p - s < .12 * atr && (r == null || p - s <= r - p)) return '<i class="kt8 u">接近支撑</i>';
    if (r != null && r - p < .12 * atr) return '<i class="kt8 d">接近阻力</i>';
  } catch (e) {}
  return "";
}

/* ---------- 3) weekend calendar ---------- */
const MYT8 = 8 * 3600;
function mytParts8(ts) { const t = new Date((ts + MYT8) * 1000); return {dw: t.getUTCDay(), y: t.getUTCFullYear(), mo: t.getUTCMonth(), d: t.getUTCDate(), h: t.getUTCHours()}; }
function nextOpen8(now) {   /* Monday 06:00 Malaysia time */
  const q = mytParts8(now), add = (1 - q.dw + 7) % 7;
  let t = Date.UTC(q.y, q.mo, q.d + add, 6, 0, 0) / 1000 - MYT8;
  if (t <= now) t += 7 * 86400;
  return t;
}
function closed8(now) { const q = mytParts8(now); return q.dw === 0 || (q.dw === 6 && q.h >= 6) || (q.dw === 1 && q.h < 6); }
function cd8(sec) { sec = Math.max(0, Math.floor(sec)); const dd = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  const z = x => String(x).padStart(2, "0"); return (dd ? dd + " 天 " : "") + z(h) + ":" + z(m) + ":" + z(s); }
function wk8() {
  const n = nowS(), ev = D.cal || [];
  if (ev.some(e => e.ts > n)) return "";
  const op = nextOpen8(n), shut = closed8(n);
  const wkStart = op - 7 * 86400 - 86400 * 1.5;
  const rv = ev.filter(e => e.ts < n && e.ts > wkStart && e.imp === "high").sort((a, b) => a.ts - b.ts);
  let h = '<div class="card wk8"><div class="wh8"><span class="wl8">' + i8("cal") + (shut ? "周末休市" : "本周数据已全部公布") + '</span><span class="wt8">马来西亚时间</span></div>' +
    '<div class="wc8"><b data-wkcd="' + op + '">' + cd8(op - n) + '</b><span>后开市 · 周一 06:00</span></div>' +
    '<div class="wr8"><span>外汇和黄金</span><b>周一 06:00 开市</b></div>' +
    '<div class="wr8"><span>加密货币</span><b class="up">周末照常交易</b></div>' +
    '<div class="wr8"><span>下周日历</span><b>周日更新</b></div></div>';
  h += '<div class="rvh8">本周回顾' + (DEMO8 ? '<i class="smp8">示例数据</i>' : "") + '<span>高影响 · 实际对比预期</span></div>';
  if (!rv.length) return h + '<div class="empty" style="margin-bottom:12px">这周的高影响数据还没有实际值。</div>';
  h += '<div class="card rv8">' + rv.map(e => {
    const a = numOf(e.a), fc = numOf(e.f); let cmp = "", cl = "";
    if (e.a && a != null && fc != null) { cmp = a > fc ? "高于预期" : a < fc ? "低于预期" : "符合预期"; cl = a > fc ? "hi" : a < fc ? "lo" : ""; }
    return '<div class="rr8"><div class="rd8"><b>' + esc(fmt(e.ts, {weekday: "short"})) + '</b><span>' + esc(hm(e.ts)) + '</span></div><div class="rn8"><div class="cc">' + flag(e.c) + esc(e.c) + '</div><div class="cnm">' + esc(e.title) + '</div>' +
      '<div class="ra8">实际 <b>' + esc(e.a || "—") + '</b> · 预期 ' + esc(e.f || "—") + '</div></div>' + (cmp ? '<span class="rs8 ' + cl + '">' + cmp + '</span>' : '<span class="rs8">没有实际值</span>') + '</div>'; }).join("") +
    '<div class="rf8">高于或低于预期是和预期比，不代表利多或利空，市场怎么解读要看当时的价格反应。</div></div>';
  return h + '<div class="rvh8">本周全部数据</div>';
}
setInterval(() => { const n = Date.now() / 1000; document.querySelectorAll("[data-wkcd]").forEach(el => { el.textContent = cd8(+el.dataset.wkcd - n); }); }, 1000);

/* ---------- 1) screenshot analysis ---------- */
let SHOT8 = null;
function demoStrip8() { return DEMO8 ? '<div class="dm8">预览版 · 价格、信号、新闻和日历都是示例数据，不是实时的。截图分析给的是演示结果。</div>' : ""; }
function openAdd8() { sheet("add8", true); }
function riskPlan8(m, dir) {
  const p = P(m), d = m.d, atr = (m.lv && num(m.lv.atr_d1)) ? m.lv.atr_d1 : p * ((m.atrp || .6) / 100);
  const rows = lvRows(m).map(x => x[0]);
  const below = rows.filter(x => x < p - .02 * atr), above = rows.filter(x => x > p + .02 * atr);
  const ks = keyLv8(m, "sup", p), kr = keyLv8(m, "res", p);
  const sup = num(ks) ? ks : below.length ? Math.max(...below) : p - .4 * atr, res = num(kr) ? kr : above.length ? Math.min(...above) : p + .5 * atr;
  const k = dir === "BUY" ? 1 : -1, key = dir === "BUY" ? sup : res, stop = key - k * .15 * atr;
  const lowE = key + k * .03 * atr, mid = (lowE + p) / 2, hw = Math.max(.005 * atr, Math.min(.05 * atr, Math.abs(p - lowE) / 4));
  const mk = (entry, zone, lbl, how) => { const risk = Math.abs(entry - stop); return {entry, zone, stop, tp: entry + k * 1.5 * risk, risk, lbl, how}; };
  return {p, sup, res, atr, d, dir,
    l: mk(lowE, null, "低风险", "等价格回到" + (dir === "BUY" ? "支撑" : "阻力") + "才进，止损最小，但可能等不到。"),
    m: mk(mid, [mid - hw, mid + hw], "中风险", "价格回到进场区就进，AI CORE 建议这个。"),
    h: mk(p, null, "高风险", "现价直接进，不等回踩，一回调就容易先亏。")};
}
function shotLines8(R, k) {
  const X = R[k], A = SHOT8.A, I = SHOT8.I, d = R.d;
  const all = [R.res, R.sup, X.tp, X.stop, X.entry].concat(X.zone || [], I ? I.ema.map(e => e.v) : []);
  if (A) { const W = A.B.slice(-A.W); all.push(Math.max(...W.map(b => b[2])), Math.min(...W.map(b => b[3]))); }
  let hi = Math.max(...all), lo = Math.min(...all); const pad = (hi - lo) * .1 || 1; hi += pad; lo -= pad;
  const y = v => 4 + (hi - v) / (hi - lo) * 92, yf = v => y(v).toFixed(1);
  const base = A ? A.n - A.W : 0, xs = i => Math.max(0, Math.min(72, (i - base) / (A ? A.W - 1 : 1) * 72)).toFixed(1);
  const ln = (v, cls, name) => '<div class="sl8 ' + cls + '" style="top:' + yf(v) + '%"><i>' + name + '</i><b>' + f(v, d) + '</b></div>';
  let lv = "";
  if (X.zone) { const t = y(X.zone[1]), b = y(X.zone[0]); lv += '<div class="sz8" style="top:' + Math.min(t, b).toFixed(1) + '%;height:' + Math.max(1.6, Math.abs(b - t)).toFixed(1) + '%"><i>可能进场区</i></div>'; }
  else lv += ln(X.entry, "en", "进场");
  lv += ln(R.res, "rs", "阻力") + ln(R.sup, "sp", "支撑") + ln(X.tp, "tp", "TP1") + ln(X.stop, "st", "STOP");
  let svg = "";
  if (I) svg += '<g class="og-ema">' + I.ema.map(e => { const ser = e.series.slice(-60);
    return '<polyline fill="none" stroke="' + e.col + '" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linejoin="round" opacity=".9" points="' + ser.map((v, i) => (i / (ser.length - 1) * 72).toFixed(2) + "," + Math.max(0, Math.min(100, y(v))).toFixed(2)).join(" ") + '"/>'; }).join("") + '</g>';
  if (A && A.tl) { const x1 = +xs(A.tl.a.i), x2 = 72, y1 = y(A.tl.a.v), y2 = y(A.tl.at(A.n - 1));
    svg += '<g class="og-tl"><line x1="' + x1 + '" y1="' + y1.toFixed(2) + '" x2="' + x2 + '" y2="' + y2.toFixed(2) + '" stroke="#e2e8f0" stroke-width="1.6" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/></g>'; }
  let h = '<div class="og-lv">' + lv + '</div>';   /* only the trade idea on the chart (boss, Dec 19) */
  if (false) {
    h += '<div class="og-sd">' + zone8(A.dem, "dm", "需求区", y, xs) + zone8(A.sup, "sp2", "供给区", y, xs) + zone8(A.obU, "obu", "看涨订单块", y, xs) + zone8(A.obD, "obd", "看跌订单块", y, xs) + '</div>';
    h += '<div class="og-fvg">' + zone8(A.fu, "fvu", "FVG 向上", y, xs) + zone8(A.fd, "fvd", "FVG 向下", y, xs) + '</div>';
    h += '<div class="og-liq">' + hl8(A.pdh, "lq", "昨天最高", y, d) + hl8(A.pdl, "lq", "昨天最低", y, d) + (A.eqh ? hl8(A.eqh.v, "lq", "等高点", y, d) : "") + (A.eql ? hl8(A.eql.v, "lq", "等低点", y, d) : "") + '</div>';
    h += '<div class="og-fib">' + (A.fib ? A.fib.lv.map(x => hl8(x.v, "fb", "Fib " + (x.r * 100).toFixed(1), y, d)).join("") : "") + '</div>';
  }
  return h;
}
function ladder8(R, k) {
  const X = R[k], sym = SHOT8.sym, pt = v => pts6(sym, R.d, Math.abs(v));
  const row = (cls, n, e, v) => '<div class="' + cls + '"><i></i><span>' + n + '</span><em>' + e + '</em><b>' + v + '</b></div>';
  const ent = X.zone ? f(X.zone[0], R.d) + " – " + f(X.zone[1], R.d) : f(X.entry, R.d);
  const top = R.dir === "BUY" ? [row("rs", "阻力", "", f(R.res, R.d)), row("tp", "TP1", "+" + pt(X.tp - X.entry) + " 点 · RR 1:1.5", f(X.tp, R.d)), row("en", X.zone ? "进场区" : "进场", "", ent), row("sp", "支撑", "", f(R.sup, R.d)), row("st", "STOP", "-" + pt(X.risk) + " 点", f(X.stop, R.d))]
    : [row("st", "STOP", "-" + pt(X.risk) + " 点", f(X.stop, R.d)), row("rs", "阻力", "", f(R.res, R.d)), row("en", X.zone ? "进场区" : "进场", "", ent), row("sp", "支撑", "", f(R.sup, R.d)), row("tp", "TP1", "+" + pt(X.entry - X.tp) + " 点 · RR 1:1.5", f(X.tp, R.d))];
  return top.join("");
}
function pickRisk8(k) {
  if (!SHOT8) return; SHOT8.k = k; const c = document.getElementById(SHOT8.id); if (!c) return;
  c.querySelectorAll(".rk8 button").forEach(b => b.classList.toggle("on", b.dataset.rk8 === k));
  const ov = c.querySelector(".ov8"); if (ov) ov.innerHTML = shotLines8(SHOT8.R, k);
  c.querySelector(".ld8").innerHTML = ladder8(SHOT8.R, k);
  c.querySelector(".rh8").textContent = SHOT8.R[k].how;
}
function analysis8(m, R) {
  const tfName = {BULL: ["上涨", "u"], BEAR: ["下跌", "d"], FLAT: ["横走", "n"]};
  const tfs = ["D1", "H4", "H1", "M5"].map(t => { const b = tfName[(m.bias || {})[t]] || ["—", "n"]; return '<span><small>' + t + '</small><i class="' + b[1] + '">' + b[0] + '</i></span>'; }).join("");
  const B = m.bars && m.bars.H1, cl = B ? B.map(b => b[4]) : [];
  let emaTxt = "K 线不够，算不出 EMA。", emaTag = "—";
  if (cl.length >= 100) { const e20 = ema(cl, 20).pop(), e50 = ema(cl, 50).pop(), e100 = ema(cl, 100).pop(), p = R.p;
    const bull = e20 > e50 && e50 > e100, bear = e20 < e50 && e50 < e100;
    emaTag = bull ? "多头" : bear ? "空头" : "交错";
    emaTxt = "H1 价格在 EMA 20 " + (p >= e20 ? "上方" : "下方") + "，EMA 20 / 50 / 100 " + (bull ? "多头排列" : bear ? "空头排列" : "还没排好") + "。"; }
  const rg = regime(m), rsi = (m.rsi && num(m.rsi.H1)) ? m.rsi.H1 : (m.eng && m.eng.rsi), adx = m.eng && m.eng.adx;
  const rsiTx = !num(rsi) ? "" : rsi >= 70 ? "偏热" : rsi <= 30 ? "偏冷" : rsi >= 55 ? "中性偏多" : rsi <= 45 ? "中性偏空" : "中性";
  const ev = nextHigh(72), ns = (D.news || []).filter(n => (n.tags || []).indexOf(m.sym) >= 0).slice(0, 1);
  const newsTx = (ns.length ? "相关新闻：" + esc(ns[0].title) + "。" : "最近没有直接相关的新闻。") + (ev ? esc(when(ev.ts)) + " 有 " + esc(ev.c + " " + ev.title) + "，前后可能先上下扫一次。" : "72 小时内没有高影响数据。");
  const sc = SC(m), ln = lean(sc), es = m.eng && m.eng.side, engDir = es || (sc >= 62 ? "BUY" : sc <= 38 ? "SELL" : null);
  const same = engDir === R.dir;
  const engTx = engDir ? "ENGINE 现在 " + esc(m.sym) + " " + (engDir === "BUY" ? "偏多" : "偏空") + "（综合 " + sc + "），" + (same ? "和截图方向一致。" : "和截图方向不同，先以信号页为准，不要急。") : "ENGINE 现在 " + esc(m.sym) + " " + ln[0] + "（综合 " + sc + "），没有明确方向，截图的想法要更小心。";
  const hold = R.dir === "BUY" ? R.sup : R.res, brk = R[SHOT8.k].stop;
  return '<div class="an8"><div class="ah8">详细市场分析</div>' +
    '<div class="dg8"><b>多周期</b><div class="mtf8">' + tfs + '</div><p>' + (m.overall ? esc(m.overall) + "。" : "") + '</p></div>' +
    '<div class="dg8"><b>趋势和结构</b><p>' + (rg ? esc(rg[0]) + "，" + esc(rg[1]) + "。" : "") + emaTxt + (R.dir === "BUY" ? "下面最近的支撑在 " + f(R.sup, R.d) + "。" : "上面最近的阻力在 " + f(R.res, R.d) + "。") + '</p></div>' +
    (SHOT8.I ? indHtml8(m, SHOT8.tf, SHOT8.I) : '') +
    '<div class="dg8"><b>新闻和情绪</b><p>' + newsTx + '</p></div>' +
    '<div class="dg8"><b>两种情况</b><div class="sc8"><div class="u"><small>守住 ' + f(hold, R.d) + '</small><p>' + (R.dir === "BUY" ? "继续往上看 TP1，再上去是 " + f(R.res, R.d) + "。" : "继续往下看 TP1，再下去是 " + f(R.sup, R.d) + "。") + '</p></div><div class="d"><small>' + (R.dir === "BUY" ? "跌破 " : "升破 ") + f(brk, R.d) + '</small><p>这个想法作废，等下一个机会。</p></div></div></div>' +
    '<div class="dg8 eg8 ' + (same ? "ok" : "no") + '">' + i8(same ? "check" : "alert") + '<p>' + engTx + '</p></div></div>';
}
function userShot8(url, text) { return '<div class="ui8">' + (url ? '<img src="' + url + '" alt="你发的图表截图">' : '<span class="nos8">' + i8("img") + '你的图（这里显示不了）</span>') + '</div>' + (text ? '<div class="ut8">' + esc(text) + '</div>' : ""); }
function out8(html, cls) {
  if (PICKW8 !== "ana") return add(html, cls);
  const box = document.getElementById("scan8"), d = document.createElement("div"); d.className = (cls || "") + " a8"; d.innerHTML = html;
  box.appendChild(d); if (d.scrollIntoView) d.scrollIntoView({behavior: "smooth", block: "start"}); return d;
}
function runShot8(url, w, h, mode) {
  if (BUSY) { toast("AI CORE 还在回答上一题。"); return; }
  sheet("add8", false);
  if (PICKW8 === "ana") { if (TAB !== "ana") go("ana"); const b = document.getElementById("scan8"); if (b) b.innerHTML = ""; }
  else { if (TAB !== "ai") go("ai"); const core = document.getElementById("core"); if (core) core.classList.add("mini"); }
  out8(userShot8(url, mode === "off" ? "帮我看这张图" : "帮我看看这张图，能做吗？"), "msg u shot8u");
  if (LIVE8 && mode === "ok") { liveShot8(url, w, h); return; }
  if (mode === "off" || (D.ui && D.ui.shot === false)) {
    out8('<div class="ah8 wn">' + i8("alert") + '截图分析暂时用不了</div><p class="p8">截图分析暂时停用，稍后再试。信号页和行情不受影响。</p><div class="ch8"><button data-go="sig">' + i8("sig") + '看信号页</button></div>', "dec s8");
    return;
  }
  BUSY = true;
  const names = ["认出品种和周期", "看趋势", "找支撑和阻力", "画可能的进场区、TP1 和止损", "跟 ENGINE 对照"];
  const st = out8('<div class="sth8"><span class="pl8"></span>正在看图</div>' + names.map(s => '<div class="st"><span class="spn"></span>' + s + '</div>').join(""), "steps");
  const ss = st.querySelectorAll(".st"); let i = 0, sym = (M() || {}).sym, tf = "H1";
  const bad = mode === "bad" || (w > 0 && h > 0 && (w < 200 || h < 150));
  const tick = () => {
    if (bad && i === 1) { st.remove(); BUSY = false; return shotBad8(); }
    if (i) ss[i - 1].classList.add("ok"); if (i < ss.length) { ss[i].classList.add("on"); i++; return setTimeout(tick, 430); }
    st.remove(); BUSY = false; shotResult8(url, sym, tf);
  };
  tick();
}
const TF8 = [["M5", "5 分钟图"], ["M15", "15 分钟图"], ["H1", "1 小时图"], ["H4", "4 小时图"], ["D1", "日线图"]];
function tfName8(t) { return (TF8.find(x => x[0] === t) || ["", t])[1]; }
function shotBad8() {
  out8('<div class="ah8 wn">' + i8("alert") + '这张图我看不清</div><p class="p8">没办法判断，免得说错。</p><ul class="bl8"><li>图太小或太糊，K 线看不出开收</li><li>右边的价格刻度可能被截掉了</li><li>认不出是哪个品种</li></ul>' +
    '<div class="tp8"><b>下次这样截</b><p>把左上角品种名和右边价格轴一起截进来，不要裁太小。</p></div><div class="ch8"><button data-act8="pick">' + i8("plus") + '重新上传</button><button data-go="sig">' + i8("sig") + '看信号页</button></div>', "dec s8");
}
function shotResult8(url, sym, tf, srv) {
  const raw = url; tf = tf || "H1"; srv = srv || {};
  const m = (sym && mk(sym)) || M(); if (!m || !num(P(m))) { shotBad8(); return; }
  const sc = SC(m), pd = srv.plan && srv.plan.dir, dir = (srv.dir === "BUY" || srv.dir === "SELL") ? srv.dir : (pd === "BUY" || pd === "SELL") ? pd : (m.eng && m.eng.side) || (sc >= 50 ? "BUY" : "SELL");
  const id = "sh8" + Date.now();
  SHOT8 = {id, sym: m.sym, k: "m", R: riskPlan8(m, dir), raw, tf}; SHOT8.I = ind8(m, tf, P(m)); SHOT8.A = sm8(m, tf);
  SHOT8.seen = Array.isArray(srv.seen) ? srv.seen.slice(0, 8) : null;
  if (srv.plan) planFromSrv8(SHOT8.R, srv.plan);
  if (!LIVE8 && !srv.think && SHOT8.A) srv = Object.assign({}, srv, demoSrv8(m, SHOT8.R, SHOT8.A, SHOT8.I, tf));
  const R = SHOT8.R, shown = !!url; if (!url && !LIVE8) url = sampleShot8();
  const intro = (dir === "BUY" ? "趋势偏多，价格在 " + f(R.sup, R.d) + " 支撑上方。可以等价格回到进场区再考虑做多。" : "趋势偏空，价格在 " + f(R.res, R.d) + " 阻力下方。可以等价格反弹到进场区再考虑做空。");
  const h = '<div class="sx8" id="' + id + '">' +
    '<div class="sh8"><span class="av8">' + MARK + '</span><div class="t8"><b>AI CORE 看图</b><small>' + esc(m.sym) + ' · ' + tfName8(tf) + ' · 从截图认出</small></div><span class="dr8 ' + (dir === "BUY" ? "up" : "dn") + '">' + (dir === "BUY" ? "偏多" : "偏空") + '</span></div>' +
    (LIVE8 ? (shown ? '' : '<div class="dmo8">你的图在这里显示不了（可能是 HEIC 格式），价位看下面的表。</div>') : '<div class="dmo8 big"><b>演示结果</b>看图的部分还没接上，这份结果不是读你的图得出的，是用 ' + esc(m.sym) + ' 的数据示范效果。' + (shown ? '' : '你的照片在这里显示不了（可能是 HEIC 格式），下面先用示例图表。') + '</div>') +
    '<div class="id8 ' + (dir === "BUY" ? "up" : "dn") + '"><b>' + (dir === "BUY" ? "思路：偏多，等回踩做多" : "思路：偏空，等反弹做空") + '</b><p>' + (txt8(srv.think) ? esc(txt8(srv.think)) : (srv.why ? esc(srv.why) + " " : "") + (verdict8(m, R, SHOT8.A, SHOT8.I) || intro)) + '</p></div>' +
    (url ? '<div class="im8 g-lv g-ema"><img src="' + url + '" alt="你发的截图，上面画好支撑、阻力、进场区、TP1 和止损"><div class="ov8">' + shotLines8(R, "m") + '</div></div>' : '') +
    '<div class="rk8" role="group" aria-label="风险选择">' + ["l", "m", "h"].map(k => '<button data-rk8="' + k + '" class="' + k + (k === "m" ? " on" : "") + '"><b>' + R[k].lbl + '</b><small>' + (R[k].zone ? f(R[k].zone[0], R.d) + "–" + f(R[k].zone[1], R.d) : f(R[k].entry, R.d)) + '</small></button>').join("") + '</div>' +
    '<p class="rh8">' + R.m.how + '</p><div class="ld8">' + ladder8(R, "m") + '</div>' +
    scen8(m, R) + detail8(m, R, SHOT8.A, SHOT8.I, srv.detail) +
    '<div class="un8">' + i8("alert") + '<p><b>看不准的地方：</b>截图没有成交量，也看不出是不是最新的行情。用前先看实时价格。</p></div>' +
    '<div class="ch8"><button data-act8="alert">' + i8("bell") + '到进场区提醒我</button><button data-go="sig">' + i8("sig") + '交易思路</button></div>' +
    '<div class="ft8">截图分析只做参考，不构成投资建议。RR 都是 1:1.5，只看 TP1。' + sidTx8(srv.sid || (!LIVE8 && D && D.sid)) + '</div></div>';
  out8(h, "dec s8");
}
function pickFile8() { const i = document.getElementById("fi8"); if (i) { i.value = ""; i.click(); } }
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act8],[data-rk8],[data-tg8],#pls8"); if (!b) return;
  if (b.id === "pls8") return openAdd8();
  if (b.dataset.rk8) return pickRisk8(b.dataset.rk8);
  if (b.dataset.act8 === "fix8") return fix8(b);
  if (b.dataset.tg8) return tgl8(b);
  if (b.dataset.act8 === "refix8") return refix8(b);
  const a = b.dataset.act8;
  if (a === "pick" || a === "pickA") { PICKW8 = a === "pickA" ? "ana" : "ai"; return pickFile8(); }
  if (/A$/.test(a)) { PICKW8 = "ana"; const k = a.slice(0, -1); return runShot8(sampleShot8(), 900, 600, k === "sample" ? "ok" : k); }
  if (a === "cal") { sheet("add8", false); NSUB = "cal"; return go("mkt"); }
  PICKW8 = "ai";
  if (a === "bad" || a === "off") return runShot8(sampleShot8(), 900, 600, a);
  if (a === "sample") return runShot8(sampleShot8(), 900, 600, "ok");
  if (a === "alert") return toast("预览版不会真的设提醒。正式版会在价格到进场区时推送给你。");
});
document.addEventListener("change", e => {
  if (!e.target || e.target.id !== "fi8") return; const fl = e.target.files && e.target.files[0]; if (!fl) return;
  const isImg = /^image\//.test(fl.type || "") || /\.(heic|heif|jpe?g|png|webp|gif|bmp|tiff?)$/i.test(fl.name || "") || !fl.type;
  if (!isImg) { toast("请选一张图片。"); return; }
  FILE8 = fl;
  const tryLoad = (url, ok, fail) => { const im = new Image(); im.onload = () => ok(url, im.naturalWidth, im.naturalHeight); im.onerror = fail; im.src = url; };
  const go2 = (url, w, h) => runShot8(url, w, h, "ok");
  const noShow = () => runShot8(null, 0, 0, "ok");   /* the phone could not show this file here (e.g. HEIC): still run, with a sample chart */
  let url = ""; try { url = URL.createObjectURL(fl); } catch (er) {}
  const viaReader = () => { try { const r = new FileReader(); r.onload = () => tryLoad(String(r.result), go2, noShow); r.onerror = noShow; r.readAsDataURL(fl); } catch (er) { noShow(); } };
  if (url) tryLoad(url, go2, viaReader); else viaReader();
});
function sampleShot8() {   /* a drawn chart standing in for a screenshot, for the sample buttons */
  let s = 7, o = 100; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  let g = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"><rect width="300" height="200" fill="#131722"/>';
  for (let i = 0; i < 44; i++) { const c = o + (rnd() - .44) * 4, hi = Math.max(o, c) + rnd() * 2, lo = Math.min(o, c) - rnd() * 2, x = 6 + i * 6.3, y = v => 190 - (v - 80) * 3.2, col = c >= o ? "#26a69a" : "#ef5350";
    g += '<line x1="' + x + '" x2="' + x + '" y1="' + y(hi) + '" y2="' + y(lo) + '" stroke="' + col + '"/><rect x="' + (x - 2) + '" width="4" y="' + Math.min(y(o), y(c)) + '" height="' + Math.max(1, Math.abs(y(o) - y(c))) + '" fill="' + col + '"/>'; o = c; }
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(g + "</svg>");
}

/* ---------- home = 版本 8 screen 1 (chat-first) ---------- */
function greet8() { let h; try { h = parseInt(new Intl.DateTimeFormat("en-US", {timeZone: "Asia/Kuala_Lumpur", hour: "numeric", hourCycle: "h23"}).format(new Date()), 10) % 24; } catch (e) { h = (new Date().getUTCHours() + 8) % 24; }
  return h >= 5 && h < 12 ? "早上好" : h >= 12 && h < 18 ? "下午好" : "晚上好"; }
/* ---------- 分析 tab = Chart Scanner ---------- */
let PICKW8 = "ai";
function anaTab() {
  const m = M();
  const h = banners() + '<div class="card cs8"><div class="ch8h">' + i8("img") + '<div><b>截图分析</b><small>Chart Scanner</small></div></div>' +
    '<p class="p8">发一张图表截图，AI CORE 看图，画出支撑、阻力、可能的进场区、TP1 和止损，再给低、中、高风险三种做法和详细市场分析。</p>' +
    '<button class="up8" data-act8="pickA">' + i8("plus") + '从相册选图表截图</button>' +
    '<div class="tp8"><b>这样截最准</b><p>把左上角品种名和右边价格轴一起截进来，不要裁太小。</p></div>' +
    (LIVE8 ? '' : '<div class="dmo8 in">预览版：看图的部分还没接上，结果用示例数据示范。</div>') +
    '</div>' +
    '<div id="scan8"></div>';
  $("#t-ana").innerHTML = h;
}

/* ---------- calendar titles in Chinese (ForexFactory names) ---------- */
const CALZH8 = {"CPI y/y": "CPI 年率", "CPI m/m": "CPI 月率", "Core CPI m/m": "核心 CPI 月率", "Core CPI y/y": "核心 CPI 年率",
  "Federal Funds Rate": "美联储利率决议", "FOMC Statement": "FOMC 声明", "FOMC Press Conference": "FOMC 记者会", "FOMC Meeting Minutes": "FOMC 会议纪要", "FOMC Economic Projections": "FOMC 经济预测",
  "Non-Farm Employment Change": "非农就业人数", "Unemployment Rate": "失业率", "Unemployment Claims": "初请失业金人数", "Average Hourly Earnings m/m": "平均时薪月率",
  "ADP Non-Farm Employment Change": "ADP 就业人数", "JOLTS Job Openings": "JOLTS 职位空缺",
  "Core PCE Price Index m/m": "核心 PCE 物价指数月率", "Core PCE Price Index y/y": "核心 PCE 物价指数年率", "PCE Price Index m/m": "PCE 物价指数月率", "PCE Price Index y/y": "PCE 物价指数年率",
  "Advance GDP q/q": "GDP 季率初值", "Prelim GDP q/q": "GDP 季率修正值", "Final GDP q/q": "GDP 季率终值", "GDP q/q": "GDP 季率", "GDP m/m": "GDP 月率", "Prelim GDP Price Index q/q": "GDP 物价指数修正值",
  "ISM Manufacturing PMI": "ISM 制造业 PMI", "ISM Services PMI": "ISM 服务业 PMI", "Flash Manufacturing PMI": "制造业 PMI 初值", "Flash Services PMI": "服务业 PMI 初值",
  "Retail Sales m/m": "零售销售月率", "Core Retail Sales m/m": "核心零售销售月率", "PPI m/m": "PPI 月率", "Core PPI m/m": "核心 PPI 月率",
  "Existing Home Sales": "成屋销售", "New Home Sales": "新屋销售", "Building Permits": "营建许可", "Pending Home Sales m/m": "成屋签约销售月率",
  "Prelim UoM Consumer Sentiment": "密歇根消费者信心初值", "Revised UoM Consumer Sentiment": "密歇根消费者信心终值", "CB Consumer Confidence": "谘商会消费者信心",
  "Crude Oil Inventories": "EIA 原油库存", "Durable Goods Orders m/m": "耐用品订单月率", "Core Durable Goods Orders m/m": "核心耐用品订单月率", "Empire State Manufacturing Index": "纽约联储制造业指数", "Philly Fed Manufacturing Index": "费城联储制造业指数",
  "Official Bank Rate": "英国央行利率决议", "Main Refinancing Rate": "欧洲央行利率决议", "BOJ Policy Rate": "日本央行利率决议", "Cash Rate": "澳洲联储利率决议",
  "Overnight Rate": "加拿大央行利率决议", "Official Cash Rate": "新西兰联储利率决议", "SNB Policy Rate": "瑞士央行利率决议", "Monetary Policy Statement": "货币政策声明",
  "Monetary Policy Summary": "货币政策摘要", "MPC Official Bank Rate Votes": "英国央行利率投票", "BOJ Press Conference": "日本央行记者会", "ECB Press Conference": "欧洲央行记者会",
  "Employment Change": "就业人数变化", "Claimant Count Change": "申领失业金人数变化", "Trade Balance": "贸易差额", "Bank Holiday": "银行假日",
  "Tokyo Core CPI y/y": "东京核心 CPI 年率", "National Core CPI y/y": "全国核心 CPI 年率", "Retail Sales y/y": "零售销售年率", "Industrial Production m/m": "工业生产月率",
  "German Prelim CPI m/m": "德国 CPI 月率初值", "German ifo Business Climate": "德国 ifo 商业景气", "German ZEW Economic Sentiment": "德国 ZEW 经济景气"};
function calZh8(t) {
  t = String(t || ""); if (CALZH8[t]) return CALZH8[t];
  const sp = /^(.*) Speaks$/.exec(t); if (sp) return sp[1].replace("Fed Chair", "美联储主席").replace("ECB President", "欧洲央行行长").replace("BOE Gov", "英国央行行长").replace("BOJ Gov", "日本央行行长").replace("RBA Gov", "澳洲联储主席") + " 讲话";
  return t;
}

/* ---------- 桌面 = chat page ---------- */
function aiTab() {
  if (AI_INIT) return; AI_INIT = true;
  const ms = D.mkts || [], n = nowS(), ev = nextHigh(24), shut = closed8(n);
  const sub = "我在盯着 " + ms.length + " 个品种" + (shut ? "，周末休市，周一 06:00 开市。" : ev ? "，" + esc(when(ev.ts)) + " 有 " + esc(ev.c + " " + ev.title) + "。" : "。");
  const tp = ms.filter(m => num(m.chg)).map(m => '<button data-s="' + esc(m.sym) + '" data-det8="' + esc(m.sym) + '"><b>' + esc(m.sym) + '</b><span class="' + (m.chg >= 0 ? "up" : "dn") + '">' + sg(m.chg, 2) + '%</span></button>').join("");
  const sug = [
    ["黄金现在能做多吗", "看趋势、价位和风险", "黄金现在怎么看？"],
    ev ? [ev.title + " 怎么看", "公布前要注意什么", "接下来有什么重要数据？"] : ["接下来有什么重要数据", "下周要注意什么", "接下来有什么重要数据？"],
    ["这周交易复盘", "胜率和盈亏", "最近的信号表现怎样？"],
    ["今天最强的品种", ms.length + " 个里排前 5", "哪个品种最强？"]];
  $("#t-ai").innerHTML = demoStrip8() + '<div class="ctop"><span>数据 ' + esc(D.gen) + '</span><button data-act="newchat">新对话</button></div>' +
    '<div class="core g6 hc8" id="core"><canvas class="bcv gal6" id="bcv" tabindex="0" role="button" aria-label="打开 AI CORE 大脑和学习记录"></canvas></div>' +
    '<div class="hm8"><h1>' + greet8() + (D.name ? "，" + esc(D.name) : "") + '</h1><p>' + sub + '</p>' +
    (tp ? '<div class="tp8x"><div>' + tp + tp + '</div></div>' : "") +
    '<div class="sg8">' + sug.map(x => '<button data-q="' + esc(x[2]) + '"><b>' + esc(x[0]) + '</b><small>' + esc(x[1]) + '</small></button>').join("") + '</div>' +
    '<div class="g6cap">轻点星系 · AI CORE 大脑与学习记录</div></div>' + coachMem() + '<div class="chat" id="chat"></div>';
  sky6(); gal6($("#bcv"));
}

/* ---------- 行情 page (old 桌面 slot) + symbol detail with the old analysis ---------- */
let DET8 = null;
function back8() { const m = M(); return '<div class="bk8"><button data-act8="back8">' + '<svg class="ic" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>' + '行情</button><span>' + (m ? esc(m.sym) + ' · ' + esc(m.zh || "") : "") + '</span></div>'; }
function homeTab() {
  if (DET8 && mk(DET8) && !dqOk8(mk(DET8)) && !ana8Off8()) { CUR = DET8; header(); $("#t-home").innerHTML = back8() + banners() + ana8Card(mk(DET8)); window.scrollTo(0, 0); return; }
  if (DET8 && mk(DET8)) { CUR = DET8; header(); anaTabOld(); window.scrollTo(0, 0); return; }
  DET8 = null;
  $("#t-home").innerHTML = banners() + '<div class="pg8"><h2>行情</h2></div>' + mktList6();
}
document.addEventListener("click", e => {
  const t = e.target.closest("button"); if (!t || !D || !D.mkts) return;
  if (t.dataset.act8 === "back8") { DET8 = null; homeTab(); window.scrollTo(0, 0); return; }
  if (t.dataset.t === "home") { DET8 = null; return; }
  if (t.classList.contains("mr6") && TAB === "home") { DET8 = t.dataset.s; return; }   /* main handler then picks it and re-renders */
  if (t.dataset.det8 && TAB === "ai") { const s2 = t.dataset.det8; DET8 = s2; setTimeout(() => go("home"), 0); }
});

/* optional correction of what was read from the screenshot (never asked up front) */
function fix8(btn) {
  const box = btn.closest(".sx8"); if (!box || box.querySelector(".cf8")) return;
  const ms = D.mkts || [], cur = SHOT8 && SHOT8.id === box.id ? SHOT8 : null; if (!cur) return;
  const d = document.createElement("div"); d.className = "cf8w";
  d.innerHTML = '<div class="cf8"><label>品种<select class="cs8s">' + ms.map(m => '<option value="' + esc(m.sym) + '"' + (m.sym === cur.sym ? " selected" : "") + '>' + esc(m.sym) + (m.zh ? " " + esc(m.zh) : "") + '</option>').join("") + '</select></label>' +
    '<label>周期<select class="cs8t">' + TF8.map(x => '<option value="' + x[0] + '"' + (x[0] === cur.tf ? " selected" : "") + '>' + x[1] + '</option>').join("") + '</select></label></div>' +
    '<div class="ch8"><button data-act8="refix8">' + i8("check") + '按这个重新看</button></div>';
  box.querySelector(".sh8").after(d);
}
function refix8(btn) {
  const box = btn.closest(".sx8"); if (!box || !SHOT8) return;
  const s2 = box.querySelector(".cs8s").value, t2 = box.querySelector(".cs8t").value, raw = SHOT8.raw;
  const card = box.closest(".dec"); if (card) card.remove();
  shotResult8(raw, s2, t2);
}

/* ---------- indicators for 截图分析 (AI CORE 计算) ---------- */
const EMAC8 = [[20, "#d4af37"], [50, "#38bdf8"], [100, "#a78bfa"], [150, "#f472b6"]];
function barsOf8(m, tf) { const B = m.bars || {}; return B[tf] || (tf === "M15" ? B.M5 || B.H1 : null) || B.H1 || B.M5 || null; }
function rsi8(c, n) { n = n || 14; if (c.length <= n) return null; let g = 0, l = 0;
  for (let i = 1; i <= n; i++) { const d = c[i] - c[i - 1]; if (d > 0) g += d; else l -= d; }
  g /= n; l /= n; for (let i = n + 1; i < c.length; i++) { const d = c[i] - c[i - 1]; g = (g * (n - 1) + Math.max(d, 0)) / n; l = (l * (n - 1) + Math.max(-d, 0)) / n; }
  return l === 0 ? 100 : 100 - 100 / (1 + g / l); }
function atr8(B, n) { n = n || 14; if (!B || B.length <= n) return null; const tr = B.map((b, i) => i ? Math.max(b[2] - b[3], Math.abs(b[2] - B[i - 1][4]), Math.abs(b[3] - B[i - 1][4])) : b[2] - b[3]);
  let a = tr.slice(1, n + 1).reduce((x, y) => x + y, 0) / n; for (let i = n + 1; i < tr.length; i++) a = (a * (n - 1) + tr[i]) / n; return a; }
function adx8(B, n) { n = n || 14; if (!B || B.length < n * 3) return null; let tr = 0, pd = 0, md = 0, adx = null; const dx = [];
  for (let i = 1; i < B.length; i++) { const up = B[i][2] - B[i - 1][2], dn = B[i - 1][3] - B[i][3], t = Math.max(B[i][2] - B[i][3], Math.abs(B[i][2] - B[i - 1][4]), Math.abs(B[i][3] - B[i - 1][4]));
    const p = up > dn && up > 0 ? up : 0, q = dn > up && dn > 0 ? dn : 0;
    if (i <= n) { tr += t; pd += p; md += q; if (i < n) continue; } else { tr = tr - tr / n + t; pd = pd - pd / n + p; md = md - md / n + q; }
    const pi = tr ? 100 * pd / tr : 0, mi = tr ? 100 * md / tr : 0, x = pi + mi ? 100 * Math.abs(pi - mi) / (pi + mi) : 0; dx.push(x);
    if (dx.length === n) adx = dx.reduce((a, b) => a + b, 0) / n; else if (dx.length > n) adx = (adx * (n - 1) + x) / n; }
  return adx; }
function ind8(m, tf, p) {
  const B = barsOf8(m, tf); if (!B || B.length < 30) return null;
  const c = B.map(b => b[4]), out = {tf: B === (m.bars || {})[tf] ? tf : null, n: c.length};
  out.ema = EMAC8.map(([n, col]) => { const e = ema(c, n), v = e[e.length - 1], v5 = e[e.length - 6]; return {n, col, v, ok: c.length >= n, slope: v - v5, series: e}; });
  out.rsi = rsi8(c, 14);
  const e12 = ema(c, 12), e26 = ema(c, 26), mac = e12.map((x, i) => x - e26[i]), sig = ema(mac, 9);
  out.macd = mac[mac.length - 1]; out.msig = sig[sig.length - 1]; out.hist = out.macd - out.msig; out.hist1 = mac[mac.length - 2] - sig[sig.length - 2];
  out.adx = adx8(B, 14); if (!num(out.adx) && m.eng) out.adx = m.eng.adx;
  out.atr = atr8(B, 14);
  const w = c.slice(-20), mid = w.reduce((a, b) => a + b, 0) / w.length, sd = Math.sqrt(w.reduce((a, b) => a + (b - mid) * (b - mid), 0) / w.length);
  out.bb = {up: mid + 2 * sd, mid, lo: mid - 2 * sd}; out.p = num(p) ? p : c[c.length - 1];
  return out;
}
function indHtml8(m, tf, I) {
  const pt = x => pts6(m.sym, m.d, Math.abs(x)), p = I.p;
  const flat = x => Math.abs(x) < (I.atr || 1) * .03;
  const emaRows = I.ema.map(e => '<div class="er8"><i style="background:' + e.col + '"></i><span>EMA ' + e.n + '</span><b>' + f(e.v, m.d) + '</b>' +
    '<em class="' + (p >= e.v ? "up" : "dn") + '">' + (p >= e.v ? "价格在上方 " : "价格在下方 ") + pt(p - e.v) + ' 点</em><small>' + (flat(e.slope) ? "走平" : e.slope > 0 ? "向上" : "向下") + (e.ok ? "" : " · K 线不够") + '</small></div>').join("");
  const e = I.ema.map(x => x.v), bull = e[0] > e[1] && e[1] > e[2] && e[2] > e[3], bear = e[0] < e[1] && e[1] < e[2] && e[2] < e[3];
  const rs = I.rsi, rsT = !num(rs) ? "" : rs >= 70 ? "偏热" : rs <= 30 ? "偏冷" : rs >= 55 ? "中性偏多" : rs <= 45 ? "中性偏空" : "中性";
  const mT = I.hist > 0 ? (I.hist > I.hist1 ? "多方动能在加强" : "多方动能在减弱") : (I.hist < I.hist1 ? "空方动能在加强" : "空方动能在减弱");
  const aT = !num(I.adx) ? "" : I.adx >= 25 ? "有趋势" : I.adx < 20 ? "震荡" : "过渡";
  const bbPos = p > I.bb.up ? "在上轨外" : p < I.bb.lo ? "在下轨外" : p >= I.bb.mid ? "在中轨和上轨之间" : "在中轨和下轨之间";
  const tfN = tfName8(I.tf || tf);
  return '<div class="dg8"><b>指标 · 图上读到的</b>' + seen8() + '</div>' +
    '<div class="dg8"><b>指标 · AI CORE 计算</b><p class="dm8s">用 ' + esc(m.sym) + ' ' + tfN + '的数据算，和你截图上画了什么无关。</p>' +
    '<div class="ers8">' + emaRows + '</div><p>' + (bull ? "四条 EMA 多头排列（20 > 50 > 100 > 150）。" : bear ? "四条 EMA 空头排列（20 < 50 < 100 < 150）。" : "四条 EMA 还没排好，方向不够一致。") + '</p>' +
    '<div class="ind8 i4">' +
      '<span>RSI 14 <b>' + (num(rs) ? Math.round(rs) : "—") + '</b><small>' + rsT + '</small></span>' +
      '<span>MACD <b>' + (I.hist >= 0 ? "+" : "") + f(I.hist, m.d) + '</b><small>' + mT + '</small></span>' +
      '<span>ADX 14 <b>' + (num(I.adx) ? Math.round(I.adx) : "—") + '</b><small>' + aT + '</small></span>' +
      '<span>ATR 14 <b>' + (num(I.atr) ? f(I.atr, m.d) : "—") + '</b><small>约 ' + (num(I.atr) ? pt(I.atr) : "—") + ' 点，用来定止损距离</small></span></div>' +
    '<div class="bb8"><span>布林带 20, 2</span><b>上 ' + f(I.bb.up, m.d) + '</b><b>中 ' + f(I.bb.mid, m.d) + '</b><b>下 ' + f(I.bb.lo, m.d) + '</b><em>价格' + bbPos + '</em></div></div>';
}

/* ---------- 截图分析: full read (价格行为 / SMC-ICT / 指标 / 背景), worked out from the symbol's bars ---------- */
function sm8(m, tf) {
  const B0 = barsOf8(m, tf); if (!B0 || B0.length < 60) return null;
  const B = B0.slice(-160), n = B.length, c = B.map(b => b[4]), last = B[n - 1], p = num(P(m)) ? P(m) : last[4];
  const atr = atr8(B, 14) || (last[2] - last[3]) || 1, A = {B, n, p, atr, W: 60};
  /* swings (3 bars each side) */
  const K = 3, sh = [], sl = [];
  for (let i = K; i < n - K; i++) {
    let hi = true, lo = true; for (let j = i - K; j <= i + K; j++) { if (j === i) continue; if (B[j][2] >= B[i][2]) hi = false; if (B[j][3] <= B[i][3]) lo = false; }
    if (hi) sh.push({i, v: B[i][2]}); if (lo) sl.push({i, v: B[i][3]});
  }
  sh.forEach((s, k) => s.lb = k ? (s.v > sh[k - 1].v ? "HH" : "LH") : "H"); sl.forEach((s, k) => s.lb = k ? (s.v > sl[k - 1].v ? "HL" : "LL") : "L");
  A.sh = sh; A.sl = sl;
  const lh = sh[sh.length - 1], ll = sl[sl.length - 1];
  A.trend = lh && ll ? (lh.lb === "HH" && ll.lb === "HL" ? "up" : lh.lb === "LH" && ll.lb === "LL" ? "dn" : "rg") : "rg";
  /* breaks: first close through each swing after it formed */
  const ev = [];
  sh.forEach(s => { for (let t = s.i + 1; t < n; t++) if (c[t] > s.v) { ev.push({i: t, dir: "up", v: s.v}); break; } });
  sl.forEach(s => { for (let t = s.i + 1; t < n; t++) if (c[t] < s.v) { ev.push({i: t, dir: "dn", v: s.v}); break; } });
  ev.sort((a, b) => a.i - b.i);
  const ded = []; ev.forEach(e => { if (!ded.length || ded[ded.length - 1].i !== e.i || ded[ded.length - 1].dir !== e.dir) ded.push(e); });
  ded.forEach((e, k) => e.kind = k && ded[k - 1].dir !== e.dir ? "CHoCH" : "BOS");
  A.brk = ded[ded.length - 1] || null; A.brkAgo = A.brk ? n - 1 - A.brk.i : null;
  if (A.brk && ((A.brk.dir === "up" && A.trend === "dn") || (A.brk.dir === "dn" && A.trend === "up"))) A.brk.kind = "CHoCH";   /* a break against the structure is a change of character */
  /* support / resistance zones from clustered swings */
  const pts = sh.map(s => s.v).concat(sl.map(s => s.v)).sort((a, b) => a - b), cl = [];
  pts.forEach(v => { const g = cl[cl.length - 1]; if (g && v - g.hi < .25 * atr) { g.hi = v; g.k++; } else cl.push({lo: v, hi: v, k: 1}); });
  const zs = cl.filter(g => g.k >= 2).map(g => ({lo: g.lo - .05 * atr, hi: g.hi + .05 * atr, k: g.k}));
  A.resZ = zs.filter(z => z.lo > p).sort((a, b) => a.lo - b.lo)[0] || null;
  A.supZ = zs.filter(z => z.hi < p).sort((a, b) => b.hi - a.hi)[0] || null;
  /* supply / demand: base candle before a strong move, still untouched */
  const bodies = B.map(b => Math.abs(b[4] - b[1])), avgB = bodies.slice(-60).reduce((a, b) => a + b, 0) / 60 || atr / 3;
  let dem = null, sup = null;
  for (let i = n - 2; i > 1 && (!dem || !sup); i--) {
    const up = B[i][4] > B[i][1], big = bodies[i] > 2.2 * avgB, base = B[i - 1];
    if (!big) continue;
    if (up && !dem) { const z = {lo: base[3], hi: Math.max(base[1], base[4]), i: i - 1}; if (z.hi < p && !B.slice(i + 1).some(b => b[4] < z.lo)) dem = z; }
    if (!up && !sup) { const z = {lo: Math.min(base[1], base[4]), hi: base[2], i: i - 1}; if (z.lo > p && !B.slice(i + 1).some(b => b[4] > z.hi)) sup = z; }
  }
  A.dem = dem; A.sup = sup;
  /* order blocks: last opposite candle before the move that broke structure */
  const ob = dir => { const e = ded.slice().reverse().find(x => x.dir === dir); if (!e) return null;
    for (let t = e.i - 1; t > Math.max(0, e.i - 15); t--) { const bull = B[t][4] > B[t][1]; if (dir === "up" ? !bull : bull) return {lo: B[t][3], hi: B[t][2], i: t, dir}; } return null; };
  A.obU = ob("up"); A.obD = ob("dn");
  /* fair value gaps still open */
  let fu = null, fd = null;
  for (let i = n - 2; i > n - 90 && i > 1 && (!fu || !fd); i--) {
    if (!fu && B[i + 1][3] > B[i - 1][2]) { const g = {lo: B[i - 1][2], hi: B[i + 1][3], i}; if (!B.slice(i + 2).some(b => b[3] <= g.lo)) fu = g; }
    if (!fd && B[i + 1][2] < B[i - 1][3]) { const g = {lo: B[i + 1][2], hi: B[i - 1][3], i}; if (!B.slice(i + 2).some(b => b[2] >= g.hi)) fd = g; }
  }
  A.fu = fu; A.fd = fd;
  /* liquidity */
  const D1 = (m.bars || {}).D1, pd = m.lv && m.lv.prev_day ? m.lv.prev_day : (D1 && D1.length > 1 ? {high: D1[D1.length - 2][2], low: D1[D1.length - 2][3]} : null);
  A.pdh = pd ? pd.high : null; A.pdl = pd ? pd.low : null;
  const eq = arr => { for (let a = arr.length - 1; a > 0; a--) for (let b = a - 1; b >= Math.max(0, a - 4); b--) if (Math.abs(arr[a].v - arr[b].v) < .08 * atr) return {v: (arr[a].v + arr[b].v) / 2, i: arr[b].i}; return null; };
  A.eqh = eq(sh); A.eql = eq(sl);
  A.liqUp = sh.filter(s => s.v > p).slice(-1)[0] || null; A.liqDn = sl.filter(s => s.v < p).slice(-1)[0] || null;
  /* candles (last 3 bars) */
  A.candle = null;
  for (let k = n - 1; k >= n - 3 && !A.candle; k--) {
    const b = B[k], a = B[k - 1], body = Math.abs(b[4] - b[1]) || atr * .01, upW = b[2] - Math.max(b[1], b[4]), dnW = Math.min(b[1], b[4]) - b[3], ago = n - 1 - k;
    if (a[4] < a[1] && b[4] > b[1] && b[4] >= a[1] && b[1] <= a[4]) A.candle = {t: "看涨吞没", u: 1, ago};
    else if (a[4] > a[1] && b[4] < b[1] && b[4] <= a[4] && b[1] >= a[1]) A.candle = {t: "看跌吞没", u: 0, ago};
    else if (dnW >= 2 * body && upW <= body) A.candle = {t: "看涨 Pin bar", u: 1, ago};
    else if (upW >= 2 * body && dnW <= body) A.candle = {t: "看跌 Pin bar", u: 0, ago};
  }
  /* chart patterns */
  A.pat = null; const H3 = sh.slice(-3), L3 = sl.slice(-3);
  if (H3.length === 3 && H3[1].v > H3[0].v && H3[1].v > H3[2].v && Math.abs(H3[0].v - H3[2].v) < .4 * atr && H3[1].v - Math.max(H3[0].v, H3[2].v) > .4 * atr) A.pat = {t: "头肩顶", u: 0};
  else if (L3.length === 3 && L3[1].v < L3[0].v && L3[1].v < L3[2].v && Math.abs(L3[0].v - L3[2].v) < .4 * atr && Math.min(L3[0].v, L3[2].v) - L3[1].v > .4 * atr) A.pat = {t: "头肩底", u: 1};
  else if (H3.length === 3 && L3.length === 3) {
    const hf = H3[2].v < H3[1].v && H3[1].v < H3[0].v, lr = L3[2].v > L3[1].v && L3[1].v > L3[0].v, hflat = Math.abs(H3[2].v - H3[0].v) < .2 * atr, lflat = Math.abs(L3[2].v - L3[0].v) < .2 * atr;
    if (hf && lr) A.pat = {t: "对称三角形", u: null}; else if (hflat && lr) A.pat = {t: "上升三角形", u: 1}; else if (lflat && hf) A.pat = {t: "下降三角形", u: 0};
  }
  if (!A.pat) { const w = c.slice(-30), mv = w[12] - w[0], rest = w.slice(12), rg = Math.max(...rest) - Math.min(...rest);
    if (Math.abs(mv) > 3 * atr && rg < Math.abs(mv) * .4) A.pat = {t: mv > 0 ? "多头旗形" : "空头旗形", u: mv > 0 ? 1 : 0}; }
  /* trendline through the last two swing lows (up) or highs (down) */
  const tl = A.trend === "dn" ? sh.slice(-2) : sl.slice(-2);
  if (tl.length === 2 && tl[1].i > tl[0].i) { const sl2 = (tl[1].v - tl[0].v) / (tl[1].i - tl[0].i); A.tl = {a: tl[0], b: tl[1], at: i => tl[0].v + sl2 * (i - tl[0].i), up: A.trend !== "dn"}; A.tlNow = A.tl.at(n - 1); }
  /* stochastic 14,3,3 */
  const kr = []; for (let i = 13; i < n; i++) { const w = B.slice(i - 13, i + 1), hh = Math.max(...w.map(b => b[2])), lo = Math.min(...w.map(b => b[3])); kr.push(hh > lo ? (c[i] - lo) / (hh - lo) * 100 : 50); }
  const sma = (a, k) => a.map((_, i) => i < k - 1 ? null : a.slice(i - k + 1, i + 1).reduce((x, y) => x + y, 0) / k).filter(x => x != null);
  const kk = sma(kr, 3), dd = sma(kk, 3); A.stK = kk[kk.length - 1]; A.stD = dd[dd.length - 1];
  /* fibonacci of the last swing leg */
  if (lh && ll) { const up = ll.i < lh.i, hiV = lh.v, loV = ll.v, r = hiV - loV;
    A.fib = {up, hi: hiV, lo: loV, lv: [.236, .382, .5, .618, .786].map(x => ({r: x, v: up ? hiV - x * r : loV + x * r})), from: Math.min(ll.i, lh.i)}; }
  A.piv = m.lv && m.lv.pivot ? m.lv.pivot : null;
  /* background: timeframes, sessions, news */
  A.mtf = ["D1", "H4", "H1", "M15"].map(t => { const bb = (m.bars || {})[t] || (t === "M15" ? null : null); if (!bb || bb.length < 60) return [t, null];
    const cc = bb.map(b => b[4]), e20 = ema(cc, 20).pop(), e50 = ema(cc, 50).pop(), lc = cc[cc.length - 1];
    return [t, lc > e20 && e20 > e50 ? "u" : lc < e20 && e20 < e50 ? "d" : "n"]; });
  const M5 = (m.bars || {}).M5; A.ses = null;
  if (M5 && M5.length > 100) { const endTs = M5[M5.length - 1][0], S = {asia: [], ldn: [], ny: []};
    M5.filter(b => b[0] > endTs - 86400).forEach(b => { const h = mytParts8(b[0]).h; if (h >= 7 && h < 15) S.asia.push(b); if (h >= 15) S.ldn.push(b); if (h >= 21 || h < 6) S.ny.push(b); });
    const rg = a => a.length ? {hi: Math.max(...a.map(b => b[2])), lo: Math.min(...a.map(b => b[3]))} : null;
    A.ses = {asia: rg(S.asia), ldn: rg(S.ldn), ny: rg(S.ny)}; }
  A.news = (D.cal || []).filter(e => e.imp === "high" && e.ts > nowS() && e.ts - nowS() < 72 * 3600).sort((a, b) => a.ts - b.ts).slice(0, 3);
  return A;
}
const TG8 = [["lv", "关键位", "#d4af37"], ["ema", "EMA", "#38bdf8"], ["sd", "供需 · 订单块", "#a78bfa"], ["fvg", "FVG", "#5fe3cf"], ["liq", "流动性", "#f472b6"], ["fib", "斐波那契", "#fbbf24"], ["tl", "趋势线", "#e2e8f0"]];
function tgl8(btn) { const box = btn.closest(".sx8"), g = btn.dataset.tg8, im = box.querySelector(".im8"); im.classList.toggle("g-" + g); btn.classList.toggle("on", im.classList.contains("g-" + g)); }
function zone8(z, cls, lbl, y, xs) { if (!z) return ""; const t = y(z.hi), b = y(z.lo); if (b < 0 || t > 100) return "";
  const top = Math.max(0, Math.min(t, b)), ht = Math.max(1.4, Math.min(100, Math.max(t, b)) - top);
  return '<div class="bx8 ' + cls + '" style="left:' + xs(z.i) + '%;top:' + top + '%;height:' + ht + '%"><i>' + lbl + '</i></div>'; }
function hl8(v, cls, lbl, y, d) { if (!num(v)) return ""; const yy = y(v); if (yy < 1 || yy > 99) return ""; return '<div class="hl8 ' + cls + '" style="top:' + yy + '%"><i>' + lbl + '</i><b>' + f(v, d) + '</b></div>'; }

function sec8(title, verdict, body, open) { return '<details class="dt8"' + (open ? " open" : "") + '><summary><b>' + title + '</b><span>' + verdict + '</span>' + '<svg class="ic" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></summary><div class="dtb8">' + body + '</div></details>'; }
function kv8(k, v, cls) { return '<div class="kv8"><span>' + k + '</span><b class="' + (cls || "") + '">' + v + '</b></div>'; }
function detail8(m, R, A, I, SD) {
  const d = m.d, pt = x => pts6(m.sym, d, Math.abs(x)), z = q => q ? f(q.lo, d) + " – " + f(q.hi, d) : "没找到", tN = {up: "上升结构", dn: "下降结构", rg: "区间震荡"};
  if (!A) return '<div class="dg8"><p>K 线不够，做不了详细分析。</p></div>';
  const seq = A.sh.slice(-2).map(s => s.lb).concat(A.sl.slice(-2).map(s => s.lb)).join(" · ");
  const brk = A.brk ? A.brk.kind + (A.brk.dir === "up" ? " 向上" : " 向下") + "（" + f(A.brk.v, d) + "，" + A.brkAgo + " 根 K 线前）" : "最近没有突破";
  const pa = kv8("市场结构", tN[A.trend] + "（" + seq + "）", A.trend === "up" ? "up" : A.trend === "dn" ? "dn" : "") + kv8("最近突破", brk, A.brk ? (A.brk.dir === "up" ? "up" : "dn") : "") +
    kv8("阻力区", z(A.resZ)) + kv8("支撑区", z(A.supZ)) + kv8("供给区", z(A.sup)) + kv8("需求区", z(A.dem)) +
    kv8("趋势线", A.tl ? (A.tl.up ? "上升趋势线" : "下降趋势线") + "，现在在 " + f(A.tlNow, d) : "画不出") +
    kv8("K 线形态", A.candle ? A.candle.t + (A.candle.ago ? "（" + A.candle.ago + " 根前）" : "（最新一根）") : "最近 3 根没有明显形态", A.candle ? (A.candle.u ? "up" : "dn") : "") +
    kv8("图形形态", A.pat ? A.pat.t : "没有成形的形态", A.pat && A.pat.u != null ? (A.pat.u ? "up" : "dn") : "");
  const smc = kv8("看涨订单块", z(A.obU), A.obU ? "up" : "") + kv8("看跌订单块", z(A.obD), A.obD ? "dn" : "") + kv8("FVG 向上（未补）", z(A.fu)) + kv8("FVG 向下（未补）", z(A.fd)) +
    kv8("昨天最高 / 最低", (num(A.pdh) ? f(A.pdh, d) : "—") + " / " + (num(A.pdl) ? f(A.pdl, d) : "—")) +
    kv8("等高点", A.eqh ? f(A.eqh.v, d) + "，上方有止损单可能被扫" : "没有") + kv8("等低点", A.eql ? f(A.eql.v, d) + "，下方有止损单可能被扫" : "没有") +
    kv8("上方最近流动性", A.liqUp ? f(A.liqUp.v, d) : "—") + kv8("下方最近流动性", A.liqDn ? f(A.liqDn.v, d) : "—");
  const st = num(A.stK) ? Math.round(A.stK) + " / " + Math.round(A.stD) + (A.stK >= 80 ? "，超买区" : A.stK <= 20 ? "，超卖区" : A.stK > A.stD ? "，K 在 D 上方" : "，K 在 D 下方") : "—";
  const fib = A.fib ? A.fib.lv.map(x => '<span>' + (x.r * 100).toFixed(1) + '% <b>' + f(x.v, d) + '</b></span>').join("") : "";
  const pv = A.piv ? ["R2", "R1", "P", "S1", "S2"].filter(k => num(A.piv[k])).map(k => '<span>' + k + ' <b>' + f(A.piv[k], d) + '</b></span>').join("") : "";
  const ind = (I ? indHtml8(m, SHOT8.tf, I) : "") + '<div class="dg8"><b>更多指标</b>' + kv8("随机指标 14,3,3", st) +
    '<div class="fl8"><em>斐波那契回撤' + (A.fib ? "（" + (A.fib.up ? "上涨段 " : "下跌段 ") + f(A.fib.lo, d) + " → " + f(A.fib.hi, d) + "）" : "") + '</em>' + (fib || "<span>—</span>") + '</div>' +
    '<div class="fl8"><em>枢轴点 Pivot</em>' + (pv || "<span>—</span>") + '</div></div>';
  const mtfN = {u: ["上涨", "u"], d: ["下跌", "d"], n: ["横走", "n"]};
  const mtf = '<div class="mtf8">' + A.mtf.map(([t, v]) => { const q = mtfN[v] || ["—", "n"]; return '<span><small>' + t + '</small><i class="' + q[1] + '">' + q[0] + '</i></span>'; }).join("") + '</div>';
  const sr = (nm, q) => kv8(nm, q ? f(q.lo, d) + " – " + f(q.hi, d) + (A.p > q.hi ? "，现价在上方" : A.p < q.lo ? "，现价在下方" : "，现价在区间内") : "没有数据");
  const ses = A.ses ? sr("亚洲盘区间", A.ses.asia) + sr("伦敦盘区间", A.ses.ldn) + sr("纽约盘区间", A.ses.ny) : kv8("交易时段", "没有 M5 数据");
  const nw = A.news.length ? A.news.map(e => kv8(esc(when(e.ts)), esc(e.c + " " + e.title), "amb")).join("") : kv8("重要新闻", closed8(nowS()) ? "周末休市，下周日历周日更新" : "72 小时内没有高影响数据");
  const bg = '<div class="dg8"><b>多周期方向</b>' + mtf + '</div><div class="dg8"><b>交易时段（马来西亚时间）</b>' + ses + '</div><div class="dg8"><b>接下来的重要新闻</b>' + nw + '</div>';
  const up = A.mtf.filter(x => x[1] === "u").length, dn = A.mtf.filter(x => x[1] === "d").length;
  const sv = k => srvSec8(SD, k), seenB = LIVE8 ? '<div class="dg8"><b>图上读到的</b>' + seen8() + '</div>' : "";
  return '<div class="an8"><div class="ah8">详细分析</div>' +
    sec8("价格行为", tN[A.trend] + (A.brk ? " · " + A.brk.kind + (A.brk.dir === "up" ? " 向上" : " 向下") : ""), sv("价格行为") || pa) +
    sec8("SMC / ICT", (A.obU || A.obD ? "有订单块" : "没有订单块") + " · " + (A.fu || A.fd ? "有未补 FVG" : "没有未补 FVG"), sv("SMC/ICT") || smc) +
    sec8("指标", "EMA 20 / 50 / 100 / 150 · RSI " + (I && num(I.rsi) ? Math.round(I.rsi) : "—") + " · ADX " + (I && num(I.adx) ? Math.round(I.adx) : "—"), sv("指标") ? seenB + sv("指标") : ind) +
    sec8("背景", "多周期 " + up + " 上 " + dn + " 下 · " + (A.news.length ? A.news.length + " 个大消息" : "没有大消息"), sv("背景") || bg) + '</div>';
}
function verdict8(m, R, A, I) {
  if (!A) return "";
  const tN = {up: "上升结构", dn: "下降结构", rg: "区间震荡"}, bits = [tN[A.trend]];
  if (A.brk && A.brkAgo <= 20) bits.push("刚" + (A.brk.kind === "BOS" ? "确认 BOS " : "出现 CHoCH ") + (A.brk.dir === "up" ? "向上" : "向下"));
  if (R.dir === "BUY" && A.dem) bits.push("下方有需求区 " + f(A.dem.lo, R.d) + " – " + f(A.dem.hi, R.d));
  if (R.dir === "SELL" && A.sup) bits.push("上方有供给区 " + f(A.sup.lo, R.d) + " – " + f(A.sup.hi, R.d));
  if (I) { const e = I.ema.map(x => x.v); if (e[0] > e[1] && e[1] > e[2] && e[2] > e[3]) bits.push("四条 EMA 多头排列"); else if (e[0] < e[1] && e[1] < e[2] && e[2] < e[3]) bits.push("四条 EMA 空头排列"); }
  if (A.news.length) bits.push(esc(when(A.news[0].ts)) + " 有 " + esc(A.news[0].c + " " + A.news[0].title));
  return bits.join("，") + "。" + "建议中风险：进场区 " + f(R.m.zone[0], R.d) + " – " + f(R.m.zone[1], R.d) + "，止损 " + f(R.m.stop, R.d) + "，TP1 " + f(R.m.tp, R.d) + "。";
}

function scen8(m, R) {
  const sc = SC(m), ln = lean(sc), es = m.eng && m.eng.side, engDir = es || (sc >= 62 ? "BUY" : sc <= 38 ? "SELL" : null), same = engDir === R.dir;
  const engTx = engDir ? "ENGINE 现在 " + esc(m.sym) + " " + (engDir === "BUY" ? "偏多" : "偏空") + "（综合 " + sc + "），" + (same ? "和截图方向一致。" : "和截图方向不同，先以信号页为准，不要急。") : "ENGINE 现在 " + esc(m.sym) + " " + ln[0] + "（综合 " + sc + "），没有明确方向，截图的想法要更小心。";
  const hold = R.dir === "BUY" ? R.sup : R.res, brk = R[SHOT8.k].stop;
  return '<div class="an8"><div class="dg8"><b>两种情况</b><div class="sc8"><div class="u"><small>守住 ' + f(hold, R.d) + '</small><p>' + (R.dir === "BUY" ? "继续往上看 TP1，再上去是 " + f(R.res, R.d) + "。" : "继续往下看 TP1，再下去是 " + f(R.sup, R.d) + "。") + '</p></div><div class="d"><small>' + (R.dir === "BUY" ? "跌破 " : "升破 ") + f(brk, R.d) + '</small><p>这个想法作废，等下一个机会。</p></div></div></div>' +
    '<div class="dg8 eg8 ' + (same ? "ok" : "no") + '">' + i8(same ? "check" : "alert") + '<p>' + engTx + '</p></div></div>';
}

/* ---------- live: 截图分析 through the panel API ---------- */
function offShot8() { out8('<div class="ah8 wn">' + i8("alert") + '截图分析暂时用不了</div><p class="p8">截图分析暂时停用，稍后再试。信号页和行情不受影响。</p><div class="ch8"><button data-go="sig">' + i8("sig") + '看信号页</button></div>', "dec s8"); }
function shrink8(url, w, h) {   /* JPEG, longest side 1600px; falls back to the original file */
  return new Promise(res0 => {
    let fin = false; const res = x => { if (!fin) { fin = true; res0(x); } }; setTimeout(() => res(FILE8), 4000);
    if (!url || !w || !h) return res(FILE8);
    try { const k = Math.min(1, 1600 / Math.max(w, h)), cv = document.createElement("canvas"); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
      const im = new Image(); im.onload = () => { try { cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height); cv.toBlob(b => res(b || FILE8), "image/jpeg", .85); } catch (e) { res(FILE8); } };
      im.onerror = () => res(FILE8); im.src = url; } catch (e) { res(FILE8); }
  });
}
async function fullSnap8() {   /* the link version can leave out K 线; fetch the full snapshot once */
  if (!hasApi() || (D.mkts || []).some(m => m.bars && m.bars.H1)) return;
  const r = await api("/api/snap?x=1", {wait: 30000});
  if (r && r.ok && r.snap && r.snap.v) { const keep = D.api; D = r.snap; D.api = D.api || keep; D.mkts = D.mkts || []; normCal(); }
}
async function liveShot8(url, w, h) {
  if (!hasApi() || (D.ui && D.ui.shot === false)) { offShot8(); return; }
  BUSY = true;
  const names = ["认出品种和周期", "看趋势", "找支撑和阻力", "画可能的进场区、TP1 和止损", "跟 ENGINE 对照"];
  const st = out8('<div class="sth8"><span class="pl8"></span>正在看图</div>' + names.map(x => '<div class="st"><span class="spn"></span>' + x + '</div>').join(""), "steps");
  const ss = st.querySelectorAll(".st"); let i = 0, done = false;
  const tick = () => { if (done) return; if (i) ss[i - 1].classList.add("ok"); if (i < ss.length - 1) { ss[i].classList.add("on"); i++; } setTimeout(tick, 700); };
  tick();
  let r = null;
  try { const body = await shrink8(url, w, h); if (!body) throw 0;
    r = await api("/api/shot", {body, type: body.type || "application/octet-stream", wait: 90000}); } catch (e) { r = null; }
  if (r && r.ok && r.sym) await fullSnap8();
  done = true; st.remove(); BUSY = false;
  if (!r || (!r.ok && r.code !== "unreadable")) { offShot8(); return; }
  if (r.code === "unreadable" || r.readable === false) { shotBad8(); return; }
  const m = mk(r.sym);
  if (!m || !num(P(m))) { out8('<div class="ah8 wn">' + i8("alert") + '认出 ' + esc(r.sym) + (r.tf ? " · " + esc(tfName8(r.tf)) : "") + '</div><p class="p8">这个品种不在 AI CORE 盯的品种里，算不了进场、止损和 TP1。' + (r.why ? esc(r.why) : "") + '</p>', "dec s8"); return; }
  shotResult8(url && w ? url : null, r.sym, r.tf || "H1", r);
}
function planFromSrv8(R, pl) {   /* optional: the server can send its own levels; anything missing keeps the panel's numbers */
  ["l", "m", "h"].forEach(k => { const x = pl[k]; if (!x || !R[k]) return;
    ["entry", "stop", "tp"].forEach(f2 => { if (num(x[f2])) R[k][f2] = x[f2]; });
    if (Array.isArray(x.zone) && x.zone.length === 2 && num(x.zone[0]) && num(x.zone[1])) R[k].zone = x.zone;
    R[k].risk = Math.abs(R[k].entry - R[k].stop); });
  if (num(pl.sup)) R.sup = pl.sup; if (num(pl.res)) R.res = pl.res;
}
function seen8() {
  if (!LIVE8) return '<div class="seen8"><span>蓝色均线</span><span>K 线</span><span>价格轴</span></div><p class="dm8s">演示：正式版会列出你截图上真的画了的指标，比如你自己加的 EMA、布林带、成交量。</p>';
  return SHOT8 && SHOT8.seen && SHOT8.seen.length ? '<div class="seen8">' + SHOT8.seen.map(x => '<span>' + esc(x) + '</span>').join("") + '</div>' : '<p class="dm8s">截图上没看到别的指标。</p>';
}

/* ---------- 教育 / 模拟信号 label (boss Dec 19: ENGINE has no proven edge yet) ---------- */
var EDU8_T = "教育 / 模拟信号", EDU8_L = "尚未通过回测验证，仅供学习参考，不是交易建议";
function edu8Box() {
  return '<div class="edu8" role="note"><span class="edu8b">' + EDU8_T + '</span><span class="edu8l">' + EDU8_L + '</span></div>';
}
function sigTab() {
  sigTabOld();
  const el = document.getElementById("t-sig"); if (!el) return;
  const card = el.querySelector(".card");
  if (card) card.insertAdjacentHTML("beforebegin", edu8Box()); else el.insertAdjacentHTML("afterbegin", edu8Box());
}
function sigBox(s) {
  const h = sigBoxOld(s); if (!h) return h;
  return h.replace('<div class="nums">', '<div class="edu8s">' + EDU8_T + '</div><div class="nums">');
}
function ideaCard6(s) {
  const h = ideaCard6Old(s);
  const band = '<div style="margin:12px 16px 0;padding:9px 11px;border-radius:10px;background:#F1E8D8;border:1px solid #E0CFAF;font-size:12px;line-height:1.5;color:#5A4A36">' +
    '<b style="color:#8A5A10;font-weight:700">' + EDU8_T + '</b><br>' + EDU8_L + '</div>';
  const bar = '<div style="height:5px;background:linear-gradient(90deg,#E08A1E,#D6A640)"></div>';
  return h.indexOf(bar) >= 0 ? h.replace(bar, bar + band) : band + h;
}
function tpPart6(m, p) {
  const h = tpPart6Old(m, p);
  if (!sigsOf(m.sym).find(x => x.oc === "OPEN")) return h;
  return h.replace(/<\/div>$/, '<div class="edu8s" style="margin-top:8px">' + EDU8_T + ' · ' + EDU8_L + '</div></div>');
}

/* server step 2 (Dec 19 "改成这样"): think + detail paragraphs written from real MT5 data; absent when step 2 fails */
function txt8(v) { if (Array.isArray(v)) v = v.filter(x => typeof x === "string").join("\n"); return typeof v === "string" ? v.trim() : ""; }
function srvSec8(SD, k) {
  if (!SD || typeof SD !== "object") return "";
  const alt = {"SMC/ICT": ["SMC/ICT", "SMC / ICT", "SMC", "smc"], "价格行为": ["价格行为", "price"], "指标": ["指标", "ind"], "背景": ["背景", "ctx"]}[k] || [k];
  let t = ""; for (const a of alt) { t = txt8(SD[a]); if (t) break; }
  return t ? t.split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => '<p class="p8 sd8">' + esc(x) + '</p>').join("") : "";
}

/* preview only: a sample of what the server's step 2 sends (think + detail), written from the demo numbers */
function demoSrv8(m, R, A, I, tf) {
  const d = R.d, F = v => f(v, d), Z = q => q ? F(q.lo) + " – " + F(q.hi) : null, buy = R.dir === "BUY", X = R.m;
  const tN = {up: "上升结构", dn: "下降结构", rg: "区间震荡"}, nm = esc(m.sym) + " " + tfName8(tf);
  const brk = A.brk ? (A.brk.kind === "BOS" ? "确认了 BOS " : "出现了 CHoCH ") + (A.brk.dir === "up" ? "向上" : "向下") : "";
  const think = nm + " 现在是" + tN[A.trend] + (brk && A.brkAgo <= 20 ? "，" + A.brkAgo + " 根 K 线前刚" + brk : "") + "，" + (buy ? "买方占上风" : "卖方占上风") + "。" +
    "比较稳的做法是等价格" + (buy ? "回到" : "反弹到") + " " + F(X.zone[0]) + " – " + F(X.zone[1]) + " 再进，止损放在 " + F(X.stop) + "，TP1 看 " + F(X.tp) + "。" +
    "如果" + (buy ? "跌破 " + F(R.sup) : "站上 " + F(R.res)) + "，这个思路就不成立，先观望。";
  const seq = A.sh.slice(-2).map(x => x.lb).concat(A.sl.slice(-2).map(x => x.lb)).join("、");
  const P0 = num(A.p) ? A.p : R.p, wh = v => (v >= P0 ? "上方 " : "下方 "), whq = q => (q.lo >= P0 ? "上方 " : q.hi <= P0 ? "下方 " : "现价附近 ");
  const pa = [
    "最近的高低点是 " + (seq || "—") + "，属于" + tN[A.trend] + "。" + (brk ? "价格在 " + F(A.brk.v) + " " + brk + "，" + (A.brk.kind === "BOS" ? "说明原来的方向还在延续。" : "说明方向可能要转。") : "最近没有明显突破，先看区间两边。"),
    [Z(A.resZ) ? "阻力区在 " + Z(A.resZ) : "", Z(A.supZ) ? "支撑区在 " + Z(A.supZ) : ""].filter(Boolean).join("，") + (A.resZ || A.supZ ? "。" : "") + (A.candle ? "最近出现" + A.candle.t + "，" + (A.candle.u ? "偏向买方。" : "偏向卖方。") : "最近几根 K 线没有明显形态。")
  ].join("\n");
  const smc = [
    (A.obU ? whq(A.obU) + Z(A.obU) + " 有看涨订单块，价格到这里容易有买盘。" : "") + (A.obD ? whq(A.obD) + Z(A.obD) + " 有看跌订单块，价格到这里容易有卖压。" : "") + (!A.obU && !A.obD ? "附近没有明显的订单块。" : ""),
    (A.fu ? "还有一个向上 FVG " + Z(A.fu) + " 没补。" : A.fd ? "还有一个向下 FVG " + Z(A.fd) + " 没补。" : "附近的 FVG 都已经补完。") +
    (A.eqh ? wh(A.eqh.v) + F(A.eqh.v) + " 是等高点，那里堆着止损单，价格可能先去扫一下。" : A.liqUp ? "上方最近的流动性在 " + F(A.liqUp.v) + "。" : "") +
    (A.eql ? wh(A.eql.v) + F(A.eql.v) + " 是等低点，也要留意被扫。" : "")
  ].join("\n");
  let ind = "K 线不够，指标算不准。";
  if (I) {
    const e = I.ema.map(x => x.v), bull = e[0] > e[1] && e[1] > e[2] && e[2] > e[3], bear = e[0] < e[1] && e[1] < e[2] && e[2] < e[3];
    ind = [
      "EMA 20 / 50 / 100 / 150 " + (bull ? "是多头排列，" : bear ? "是空头排列，" : "交叉在一起，方向不算清楚，") + "价格在 EMA 20（" + F(e[0]) + "）" + (I.p >= e[0] ? "上方" : "下方") + "。",
      (num(I.rsi) ? "RSI " + Math.round(I.rsi) + (I.rsi >= 70 ? "，偏热，追" + (buy ? "多" : "空") + "要小心。" : I.rsi <= 30 ? "，偏冷。" : "，还没到超买超卖。") : "") +
      (num(I.hist) ? "MACD 柱子" + (I.hist >= 0 ? "在零上" : "在零下") + (num(I.hist1) ? (Math.abs(I.hist) >= Math.abs(I.hist1) ? "、在放大" : "、在缩小") : "") + "。" : "") +
      (num(I.adx) ? "ADX " + Math.round(I.adx) + (I.adx >= 25 ? "，趋势够强。" : I.adx >= 20 ? "，趋势一般。" : "，趋势偏弱，容易来回扫。") : "") +
      (num(I.atr) ? "ATR 大约 " + pts6(m.sym, d, I.atr) + " 点，止损就是按它算的。" : "")
    ].join("\n");
  }
  const up = A.mtf.filter(x => x[1] === "u").length, dn = A.mtf.filter(x => x[1] === "d").length;
  const bg = [
    "多周期看，" + A.mtf.map(([t, v]) => t + " " + (v === "u" ? "向上" : v === "d" ? "向下" : "横走")).join("、") + "，" + (up > dn ? "大方向偏多。" : dn > up ? "大方向偏空。" : "方向不一致，仓位要轻。"),
    A.news.length ? "接下来要留意 " + esc(when(A.news[0].ts)) + " 的 " + esc(A.news[0].c + " " + A.news[0].title) + "，公布前后波动会变大，最好避开那段时间进场。" : (closed8(nowS()) ? "现在周末休市，周一开盘前不用急。" : "72 小时内没有高影响数据，消息面比较安静。")
  ].join("\n");
  return {think, detail: {"价格行为": pa, "SMC/ICT": smc, "指标": ind, "背景": bg}};
}

/* ---------- JFI (Dec 19): data status, server key levels, A 市场分析 ---------- */
const DQ8 = {LIVE: "实时", MARKET_CLOSED: "休市", STALE: "数据过期", DISCONNECTED: "数据断线", DATA_GAP: "数据缺口", UNKNOWN: "数据状态不明"};
function dqName8(q) { return DQ8[q] || String(q || ""); }
function dqOk8(m) { return !m.dq || m.dq === "LIVE" || m.dq === "MARKET_CLOSED"; }
function sidTx8(sid) { return ""; }   /* boss Dec 19: keep sid in the data, never show it */
function keyArr8(m, side) { const a = m.key && Array.isArray(m.key[side]) ? m.key[side] : []; return a.map(x => num(x) ? x : x && x.v).filter(num); }
function keyRows8(m) { return keyArr8(m, "sup").concat(keyArr8(m, "res")); }
function keyLv8(m, side, p) {   /* nearest server level on the right side of price */
  const a = keyArr8(m, side).filter(v => side === "sup" ? v < p : v > p);
  return a.length ? (side === "sup" ? Math.max(...a) : Math.min(...a)) : null;
}
function demoJfi8(mkts, now) {
  const shut = closed8(now);
  mkts.forEach(m => {
    const rows = lvRows(m).filter(x => x[1] !== "轴心 P"), p = m.lv.last_close;
    const sup = rows.filter(x => x[0] < p).sort((a, b) => b[0] - a[0]).slice(0, 2), res = rows.filter(x => x[0] > p).sort((a, b) => a[0] - b[0]).slice(0, 2);
    m.key = {sup: sup.map(x => ({v: x[0], why: x[1]})), res: res.map(x => ({v: x[0], why: x[1]}))};
    m.dq = m.sym === "USOUSD" ? "STALE" : (shut && m.cls !== "crypto") ? "MARKET_CLOSED" : "LIVE";
    m.dqzh = dqName8(m.dq);
  });
}
/* sample in the exact field format the panel wants from GET /api/analyze?sym= (preview only) */
function demoAna8(m) {
  const A = sm8(m, "H1"), I = ind8(m, "H1", P(m)), d = m.d, F = v => f(v, d);
  const nm = {u: "多", d: "空", n: "震荡"}, mt = {}; (A ? A.mtf : []).forEach(([t, v]) => mt[t] = v);
  const tf9 = demoTfs8(m), why = ["M5", "H1", "H4"].map(t => t + " " + tf9[t]).join("、");
  const h1 = tf9.H1, h4 = tf9.H4, dir = h1 === "多" && h4 !== "空" ? "BUY" : h1 === "空" && h4 !== "多" ? "SELL" : "NONE";
  const ks = m.key.sup || [], kr = m.key.res || [], s1 = ks[0], r1 = kr[0], s2 = ks[1], r2 = kr[1];
  let tech = "K 线不够。", reg = "看不出。";
  if (I) {
    const e = I.ema.map(x => x.v), bull = e[0] > e[1] && e[1] > e[2], bear = e[0] < e[1] && e[1] < e[2];
    tech = "H1 EMA 20 / 50 / 100 " + (bull ? "多头排列" : bear ? "空头排列" : "缠在一起") + "，价格在 EMA 20 " + (I.p >= e[0] ? "上方" : "下方") + "；RSI " + Math.round(I.rsi) + "，MACD 柱子" + (I.hist >= 0 ? "在零上" : "在零下") + "。";
    reg = num(I.adx) ? (I.adx >= 25 ? "趋势行情（ADX " + Math.round(I.adx) + "）" : I.adx >= 20 ? "趋势偏弱（ADX " + Math.round(I.adx) + "）" : "区间震荡（ADX " + Math.round(I.adx) + "）") + "，H1 ATR 约 " + pts6(m.sym, d, I.atr) + " 点。" : "看不出。";
  }
  const lvT = x => x ? F(x.v) + (x.why ? "（" + x.why + "）" : "") : "—";
  const base = dir === "BUY" ? (s1 ? "守住 " + F(s1.v) + " 后回踩企稳，再往 " + (r1 ? F(r1.v) : "上方阻力") + " 推进。" : "回踩不破就继续向上。")
    : dir === "SELL" ? (r1 ? "压在 " + F(r1.v) + " 下方，反弹无力后往 " + (s1 ? F(s1.v) : "下方支撑") + " 回落。" : "反弹不过就继续向下。")
    : "在 " + (s1 ? F(s1.v) : "支撑") + " 到 " + (r1 ? F(r1.v) : "阻力") + " 之间来回，等一边突破。";
  const alt = dir === "BUY" ? (s1 ? "跌破 " + F(s1.v) + "，回到 " + (s2 ? F(s2.v) : "下一层支撑") + " 再看。" : "回踩跌破就转弱。")
    : dir === "SELL" ? (r1 ? "站上 " + F(r1.v) + "，反弹延伸到 " + (r2 ? F(r2.v) : "上一层阻力") + "。" : "反弹站稳就转强。")
    : "放量突破 " + (r1 ? F(r1.v) : "阻力") + " 偏多，跌破 " + (s1 ? F(s1.v) : "支撑") + " 偏空。";
  const inv = dir === "BUY" ? (s1 ? "H1 收盘跌破 " + F(s1.v) + "。" : "H1 结构转成低点下移。") : dir === "SELL" ? (r1 ? "H1 收盘站上 " + F(r1.v) + "。" : "H1 结构转成高点上移。") : "区间被收盘突破，看突破方向。";
  const nx = A && A.news.length ? esc(when(A.news[0].ts)) + " 有 " + esc(A.news[0].c + " " + A.news[0].title) + "，前后波动会放大。" : "";
  const risk = (m.dq === "MARKET_CLOSED" ? "休市中，开盘可能跳空，收盘价位到时要重看。" : "") + nx + (m.cls === "crypto" ? "周末流动性薄，容易急拉急跌。" : "") || "暂时没有特别风险，照常控制仓位。";
  const concl = dir === "BUY" ? "偏多，但不追高，等回踩支撑再看。" : dir === "SELL" ? "偏空，但不追空，等反弹到阻力再看。" : "方向不明确，先观望。";
  const big = ["D1", "W1"].map(t => t + " " + tf9[t]), small = ["M1", "M15"].map(t => t + " " + tf9[t]);
  const ref = tf9.H1, opp = {多: "空", 空: "多"}[ref], agree = a => a.every(x => x.endsWith(ref)) ? "一致" : opp && a.every(x => x.endsWith(opp)) ? "相反" : "不一致";
  const out = {ok: true, sid: D.sid, sym: m.sym, dq: m.dq, ts: m.uts, dir, tfs: tf9, dir_why: why + "（大周期 " + big.join("、") + "：" + agree(big) + "；小周期 " + small.join("、") + "：" + agree(small) + "）", tech, regime: reg,
    sup: ks.map(x => ({v: x.v, why: x.why})), res: kr.map(x => ({v: x.v, why: x.why})), base, alt, invalid: inv, risk, concl, sig: "A 市场分析，不是信号"};
  out.fund = demoFund8(m, out); return out;
}
const AN8 = {};
function loadAna8(m) {
  const k = m.sym, c = AN8[k], now = Date.now();
  if (m.ana && m.ana.sym) return m.ana;
  if (DEMO8) return (AN8[k] = {r: demoAna8(m), t: now}).r;
  if (c && c.r && now - c.t < 60000) return c.r;
  if (c && c.busy) return null;
  if (!hasApi()) return (AN8[k] = {r: {ok: false}, t: now}).r;
  AN8[k] = {busy: true, t: now};
  api("/api/analyze?sym=" + encodeURIComponent(k), {wait: 30000}).then(r => {
    AN8[k] = {r: r && r.ok ? r : {ok: false, code: r && r.code}, t: Date.now()};
    const el = document.getElementById("an9-" + k); if (el) el.outerHTML = ana8Card(mk(k) || m);
  }).catch(() => { AN8[k] = {r: {ok: false}, t: Date.now()}; const el = document.getElementById("an9-" + k); if (el) el.outerHTML = ana8Card(mk(k) || m); });
  return null;
}
function ana8Off8() { return D && D.role === "member"; }   /* owner-only for now: members see nothing new */
function ana8Card(m) {
  if (!m || ana8Off8()) return "";
  const dq = m.dq || "LIVE", head = '<h3>' + ic("layers") + '市场分析 <span class="r"><span class="dq9 ' + (dq === "LIVE" ? "ok" : dq === "MARKET_CLOSED" ? "cl" : "bad") + '">' + esc(dqName8(dq)) + '</span></span></h3>';
  const wrap = x => '<div class="card an9" id="an9-' + esc(m.sym) + '">' + head + x + '</div>';
  if (!dqOk8(m)) return wrap('<div class="no9">' + i8("alert") + '<p>' + esc(m.sym) + ' 现在' + esc(dqName8(dq)) + '，不给分析和价位。数据恢复后会自动更新。</p></div><div class="ft9">A 市场分析，不是信号</div>');
  const r = loadAna8(m);
  if (!r) return wrap('<div class="ld9" role="status"><span class="spn"></span>正在分析 ' + esc(m.sym) + '…</div><div class="sk9"><i></i><i></i><i></i></div>');
  if (!r.ok && r.code === "owner_only") return "";
  if (!r.ok && r.code === "dq") return wrap('<div class="no9">' + i8("alert") + '<p>' + esc(m.sym) + ' 的数据现在不完整，不给分析和价位。数据恢复后再看。</p></div><div class="ft9">A 市场分析，不是信号</div>');
  if (!r.ok) return wrap('<div class="no9">' + i8("alert") + '<p>市场分析暂时用不了，稍后再试。下面的 K 线和关键位不受影响。</p></div>');
  const d = m.d, F = fundData9(m, r), C = r.conf ? conf9(m, r) : (DEMO8 && r.tfs) ? conf9(m, r) : null;   /* live: only the server's own 信心度 (boss Dec 20) */
  const dz = {BUY: ["偏多", "up"], SELL: ["偏空", "dn"]}[r.dir] || ["不明确", "fl"];
  const fb = F.sum && F.sum.bias != null ? bias9(F.sum.bias) : null;
  const clash = fb && dz[1] !== "fl" && fb[1] !== "fl" && fb[1] !== dz[1];
  const v1 = a => (Array.isArray(a) ? a : []).map(x => num(x) ? x : x && x.v).filter(num);
  const s1 = v1(r.sup)[0], r1 = v1(r.res)[0];
  const hiEv = (F.cal || []).filter(e => /high/.test(e.imp || "") && e.ts > nowS()).sort((a, b) => a.ts - b.ts)[0];
  /* 1) AI CORE 结论: one sentence first */
  const head1 = r.headline ? String(r.headline) :
    dz[0] + "，" + (r.dir === "BUY" ? (num(s1) ? "等回踩 " + f(s1, d) + " 附近再看" : "等回踩再看，不追高") : r.dir === "SELL" ? (num(r1) ? "等反弹到 " + f(r1, d) + " 附近再看" : "等反弹再看，不追空") : (num(s1) && num(r1) ? "先观望，等站上 " + f(r1, d) + " 或跌破 " + f(s1, d) : "先观望")) +
    (hiEv && hiEv.ts - nowS() < 4 * 86400 ? "，" + (t => (/东京|欧元区|英国|美国|日本|澳洲|加拿大|瑞士|新西兰|美联储|央行/.test(t) ? "" : ({USD: "美国", EUR: "欧元区", GBP: "英国", JPY: "日本", AUD: "澳洲", CAD: "加拿大", CHF: "瑞士", NZD: "新西兰"}[hiEv.c] || "") + " ") + t)(calZh8(hiEv.title || "")) + " 公布前小心" : "") + "。";
  const chip = (k, v, cl) => '<span><small>' + k + '</small><b class="' + cl + '">' + v + '</b></span>';
  let h = (dq === "MARKET_CLOSED" ? '<div class="cl9">非实时 收盘回顾 · 价位是休市前的</div>' : "") +
    '<div class="vd9"><div class="vh9"><small>AI CORE 结论 · ' + esc(r.sym || m.sym) + (m.zh ? " " + esc(m.zh) : "") + '</small>' + ((F.sample || (r.hit && r.hit.sample)) && DEMO8 ? '<i class="smp9">示例</i>' : '') + '</div>' +
    '<p class="vt9">' + esc(head1) + '</p>' +
    '<div class="sm9">' + chip("技术面", dz[0], dz[1]) + chip("基本面", fb ? fb[0] : "暂无数据", fb ? fb[1] : "fl") + chip("信心度", C ? C.lvl : "暂无数据", C ? (C.lvl === "高" ? "up" : C.lvl === "中" ? "amb" : "fl") : "fl") + '</div>' +
    (clash ? '<p class="cx9">' + i8("alert") + '技术面' + dz[0] + '，基本面' + fb[0] + '，两边相反，仓位要轻。</p>' : '') + '</div>';
  /* 2) key levels + invalidation */
  const lvl = (a, cl) => { const xs = (Array.isArray(a) ? a : []).slice(0, 3); return xs.length ? xs.map((x, i) => '<span class="' + (i ? "s2" : "") + '"><b class="' + cl + '">' + f(num(x) ? x : x.v, d) + '</b>' + (x && x.why ? '<small>' + esc(x.why) + '</small>' : '') + '</span>').join("") : '<span><b>暂无数据</b></span>'; };
  h += '<div class="lv9"><div><em>关键支撑</em>' + lvl(r.sup, "up") + '</div><div><em>关键阻力</em>' + lvl(r.res, "dn") + '</div></div>' +
    (r.invalid ? '<div class="iv9"><span>失效条件</span><p>' + esc(r.invalid) + '</p></div>' : '');
  /* 3) timeframes + why */
  h += '<div class="bs9"><div class="bh9"><b>依据</b>' + (r.dir_why ? '<span class="cl2">' + esc(String(r.dir_why).replace(/（.*$/, "")) + '</span>' : '') + '</div>' + tfRow9(r.tfs) +
    (C && C.why.length ? '<ul class="cw9">' + C.why.map(([t, g]) => '<li class="' + (g > 0 ? "g" : g < 0 ? "b" : "m") + '">' + esc(t) + '</li>').join("") + '</ul>' : '') + '</div>';
  /* 4) fundamentals + analysis text, folded with one-line summaries */
  h += fundSecs9(m, r, F, hiEv);
  const det = [["技术面", r.tech], ["市场状态", r.regime], ["Base Case", r.base], ["Alternative Case", r.alt], ["风险", r.risk]].filter(x => x[1]);
  if (det.length) h += fold9("分析细节", r.base ? "Base：" + r.base : det[0][1], det.map(([k, v]) => '<div class="r9"><span>' + k + '</span><p>' + esc(v) + '</p></div>').join(""));
  /* 6) 价格行为 (owner only, VPS pa): 2–3 sentences shown, details folded; analysis only, no signal */
  const P = r.pa, pl = P && Array.isArray(P.lines) ? P.lines : [], pv = P && Array.isArray(P.avoid) ? P.avoid : [];
  if (P && P.sum) h += '<div class="bs9 pa9"><div class="bh9"><b>价格行为</b><span class="cl2">教育参考，不是交易建议</span></div><p class="fs9">' + esc(P.sum) + '</p>' +
    (pl.length || pv.length ? fold9("详细分析", pv.length ? "不做：" + pv.join("、") : pl[0], (pv.length ? '<div class="r9"><span>不做</span><p>' + esc(pv.join("；")) + '</p></div>' : '') + pl.map(x => '<div class="r9"><span>·</span><p>' + esc(x) + '</p></div>').join("")) : '') + '</div>';
  h += '<div class="ft9"><span>信号状态：' + esc(r.sig || "A 市场分析，不是信号") + '</span></div>';
  return wrap(h);
}
function fold9(t, sub, body, open) {
  return '<details class="fx9"' + (open ? " open" : "") + '><summary><b>' + t + '</b><span>' + esc(sub || "") + '</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><div>' + body + '</div></details>';
}
function evRow9(e) {
  return '<div class="ev9' + (/high/.test(e.imp || "") ? " hi" : "") + '"><div><b>' + esc((e.c ? e.c + " " : "") + calZh8(e.title || "")) + '</b><small>' + esc(when(e.ts)) + ' · ' + esc(left9(e.ts)) + '</small></div><span>预期 <b>' + esc(e.f || "—") + '</b><br>上次 ' + esc(e.p || "—") + '</span></div>';
}
function fundSecs9(m, r, F, hiEv) {
  const cs = ccy9(m.sym), none = '<p class="nd9">暂无数据</p>';
  let h = '<div class="fd9"><div class="fh9"><b>基本面</b>' + (F.sum && F.sum.why ? '<span class="cl2">' + esc(F.sum.why) + '</span>' : '') + '</div>';
  /* important data: the nearest high-impact event always shown, the rest folded */
  const cal = F.cal || [], top = hiEv || cal[0], rest = cal.filter(e => e !== top);
  h += '<div class="iq9"><em>重要数据</em>' + (top ? evRow9(top) : none) + '</div>';
  if (rest.length) h += fold9("其他数据", rest.length + " 个 · 下一个 " + when(rest[0].ts), '<div class="fl9">' + rest.map(evRow9).join("") + '</div>');
  /* news */
  const nw = F.news || [], cnt = {偏多: 0, 偏空: 0, 中性: 0}; nw.forEach(n => { if (n.bias != null) cnt[bias9(n.bias)[0]]++; });
  const nSub = !nw.length ? "暂无数据" : Object.entries(cnt).filter(x => x[1]).map(x => x[1] + " " + x[0]).join(" · ") || nw.length + " 条 · 暂无判断";
  h += fold9("新闻", nSub, nw.length ? '<div class="fl9">' + nw.map(n => { const b = n.bias != null ? bias9(n.bias) : null;
    return '<div class="nw9"><p>' + esc(n.title || "") + '</p><small>' + esc((n.src ? n.src + " · " : "") + (n.ts ? when(n.ts) : "")) + '</small><div class="jg9"><i class="' + (b ? b[1] : "fl") + '">' + (b ? b[0] : "暂无判断") + '</i>' + (b && n.why ? esc(n.why) : '') + '</div></div>'; }).join("") + '</div>' : none);
  /* central banks */
  const cbs = Array.isArray(F.cb) && F.cb.length ? F.cb : null;
  let cbB = none, cbS = "暂无数据";
  if (cbs) {
    cbB = '<div class="cb9">' + cbs.map(c => { const st = String(c.stance || ""), cl = /鹰|hawk/i.test(st) ? "up" : /鸽|dove/i.test(st) ? "dn" : "fl";
      return '<span><small>' + esc(c.bank || CB9[c.c] || c.c || "") + '</small><b>' + (num(c.rate) ? c.rate.toFixed(2) + "%" : "—") + '</b><i class="' + cl + '">' + esc(st || "—") + '</i></span>'; }).join("") + '</div>';
    if (cbs.length === 2 && num(cbs[0].rate) && num(cbs[1].rate)) { const df = cbs[0].rate - cbs[1].rate; cbS = "利率差 " + (df >= 0 ? "+" : "") + df.toFixed(2) + "%"; cbB += '<p class="fn9">' + cbS + '（' + esc(cs[0]) + ' 减 ' + esc(cs[1]) + '）' + (F.cb_note ? '，' + esc(F.cb_note) : '') + '</p>'; }
    else { const c = cbs[0]; cbS = (c.bank || CB9[c.c] || c.c) + " " + (num(c.rate) ? c.rate.toFixed(2) + "% " : "") + (c.stance || ""); if (F.cb_note) cbB += '<p class="fn9">' + esc(F.cb_note) + '</p>'; }
  }
  h += fold9("央行和利率", cbS, cbB);
  /* related markets */
  const rel = Array.isArray(F.rel) && F.rel.length ? F.rel : null, dirTx = x => { const v = String(x.dir || ""); return /up|涨|升/.test(v) ? "up" : /down|跌|降/.test(v) ? "dn" : "fl"; };
  const rSub = rel ? rel.filter(x => /DXY|US10Y/.test(x.k || "")).map(x => (x.k === "DXY" ? "美元" + ({up: "走强", dn: "走弱", fl: "持平"}[dirTx(x)]) : "收益率" + ({up: "上升", dn: "下跌", fl: "持平"}[dirTx(x)]))).join(" · ") || rel.map(x => x.name || x.k).join("、") : "暂无数据";
  h += fold9("关联市场", rSub, rel ? '<div class="rl9">' + rel.map(x => { const cl = dirTx(x); return '<span><small>' + esc(x.name || x.k || "") + '</small><b class="' + cl + '">' + ({up: "上涨", dn: "下跌", fl: "持平"}[cl]) + '</b>' + (x.chg != null ? '<em>' + esc(String(x.chg)) + '</em>' : '') + '</span>'; }).join("") + '</div>' + (F.rel_note ? '<p class="fn9">' + esc(F.rel_note) + '</p>' : '') : none);
  return h + '</div>';
}
/* 9 timeframes row (owner-only tfs from /api/analyze); hidden when missing */
const TF9 = ["M1", "M5", "M15", "M30", "H1", "H4", "D1", "W1", "MN"];
function tfRow9(t) {
  if (!t) return "";
  const map = {};
  if (Array.isArray(t)) t.forEach(x => { if (Array.isArray(x)) map[x[0]] = x[1]; else if (x && x.tf) map[x.tf] = x.s || x.state || x.v; });
  else if (typeof t === "object") Object.assign(map, t);
  const cells = TF9.filter(k => map[k] != null); if (!cells.length) return "";
  const cl = v => { v = String(v); return /多|up|bull/i.test(v) ? "u" : /空|dn|down|bear/i.test(v) ? "d" : "n"; };
  const nm = v => { v = String(v); return /^(up|bull)/i.test(v) ? "多" : /^(dn|down|bear)/i.test(v) ? "空" : /^(flat|range|n)$/i.test(v) ? "震荡" : v; };
  return '<div class="tf9" role="list" aria-label="各周期方向">' + cells.map(k => '<span role="listitem"><small>' + k + '</small><i class="' + cl(map[k]) + '">' + esc(nm(map[k])) + '</i></span>').join("") + '</div>';
}
function demoTfs8(m) {   /* preview only: EMA 20/50 per timeframe; M1/M30/W1/MN borrowed from the nearest one we have */
  const st = tf => { const B = m.bars && m.bars[tf]; if (!B || B.length < 60) return null; const c = B.map(b => b[4]), a = ema(c, 20), b = ema(c, 50), n = c.length - 1, gap = Math.abs(a[n] - b[n]) / (c[n] || 1);
    return gap < 0.0004 ? "震荡" : a[n] > b[n] ? "多" : "空"; };
  const o = {M5: st("M5"), M15: st("M15"), H1: st("H1"), H4: st("H4"), D1: st("D1")};
  o.M1 = o.M5; o.M30 = o.M15 === o.H1 ? o.H1 : "震荡"; o.W1 = o.D1; o.MN = o.D1 === "多" ? "多" : "震荡";
  const r = {}; TF9.forEach(k => r[k] = o[k] || "震荡"); return r;
}

/* 信心度 (owner only): 低 / 中 / 高 from three checks. The server may send its own as r.conf = {lvl, why: [...]}. */
function tfMap9(t) { const map = {}; if (Array.isArray(t)) t.forEach(x => { if (Array.isArray(x)) map[x[0]] = x[1]; else if (x && x.tf) map[x.tf] = x.s || x.state || x.v; }); else if (t && typeof t === "object") Object.assign(map, t);
  Object.keys(map).forEach(k => { const v = String(map[k]); map[k] = /多|up|bull/i.test(v) ? "多" : /空|dn|down|bear/i.test(v) ? "空" : "震荡"; }); return map; }
function volState9(m) {   /* H1 ATR(14) now vs its median over the last ~100 bars */
  const B = m.bars && m.bars.H1; if (!B || B.length < 60) return null;
  const tr = B.map((b, i) => i ? Math.max(b[2] - b[3], Math.abs(b[2] - B[i - 1][4]), Math.abs(b[3] - B[i - 1][4])) : b[2] - b[3]);
  const atrs = []; let a = tr.slice(1, 15).reduce((x, y) => x + y, 0) / 14; for (let i = 15; i < tr.length; i++) { a = (a * 13 + tr[i]) / 14; atrs.push(a); }
  const now = atrs[atrs.length - 1], hist = atrs.slice(-100).slice().sort((x, y) => x - y), med = hist[Math.floor(hist.length / 2)];
  return med ? {atr: now, ratio: now / med} : null;
}
function conf9(m, r) {
  if (r.conf && (r.conf.lvl || r.conf.level)) {
    const v = String(r.conf.lvl || r.conf.level), lvl = /高|high/i.test(v) ? "高" : /中|mid|med/i.test(v) ? "中" : "低";
    return {lvl, why: (Array.isArray(r.conf.why) ? r.conf.why : []).slice(0, 3).map(t => [String(t), 0])};
  }
  const T = tfMap9(r.tfs), dir = r.dir, want = dir === "BUY" ? "多" : dir === "SELL" ? "空" : null, opp = want === "多" ? "空" : want === "空" ? "多" : null;
  const why = []; let pts = 0;
  const V = volState9(m), atr = V ? V.atr : null, p = P(m);
  const volLine = () => { if (!V) return; if (V.ratio > 1.4) why.push(["波动偏大（" + V.ratio.toFixed(1) + " 倍平常），容易先被扫止损", -1]); else if (V.ratio < .7) why.push(["波动偏小，行情可能走不动", -1]); else { pts += 1; why.push(["波动正常", 1]); } };
  if (!want) {
    const ex = ["M5", "H1", "H4"].filter(k => T[k]).map(k => k + " " + T[k]).join("、");
    why.push(["方向不明确" + (ex ? "：" + ex : "") + "，先等几个周期站到同一边", -1]); volLine();
    return {lvl: "低", why: why.slice(0, 3)};
  }
  /* 1) timeframes on the same side */
  const ex = ["M5", "H1", "H4"], same = ex.filter(k => T[k] === want), ctxOpp = ["D1", "W1"].filter(k => T[k] === opp), ctxSame = ["D1", "W1"].filter(k => T[k] === want);
  const n9 = Object.values(T).filter(v => v === want).length, have = Object.keys(T).length;
  if (have) {
    if (same.length === 3 && !ctxOpp.length) { pts += 2; why.push([ex.join("、") + " 同向" + (ctxSame.length ? "，" + ctxSame.join("、") + " 也同向" : "") + (n9 >= 6 ? "（9 个周期里 " + n9 + " 个" + want + "）" : ""), 1]); }
    else if (T.H1 === want && T.H4 === want || n9 >= 5) { pts += 1; why.push([same.join("、") + (same.length ? " 同向" : "") + (ctxOpp.length ? "，" + ctxOpp.join("、") + " 反向" : "") + (ex.filter(k => !same.includes(k)).length ? "，" + ex.filter(k => !same.includes(k)).join("、") + " 还没跟上" : ""), 0]); }
    else why.push(["周期分歧大：" + ex.map(k => k + " " + (T[k] || "—")).join("、") + (ctxOpp.length ? "，" + ctxOpp.join("、") + " 反向" : ""), -1]);
  }
  /* 2) room to the level in the way, in H1 ATR */
  const lvs = (dir === "BUY" ? r.res : r.sup) || [], first = lvs.map(x => num(x) ? x : x && x.v).filter(num)[0];
  if (num(first) && num(p) && atr) {
    const k = Math.abs(first - p) / atr, nm = dir === "BUY" ? "阻力" : "支撑";
    if (k >= 1.5) { pts += 2; why.push(["离" + nm + " " + f(first, m.d) + " 还有 " + k.toFixed(1) + " ATR，空间够", 1]); }
    else if (k >= .7) { pts += 1; why.push(["离" + nm + " " + f(first, m.d) + " 还有 " + k.toFixed(1) + " ATR，空间一般", 0]); }
    else why.push(["离" + nm + " " + f(first, m.d) + " 只剩 " + k.toFixed(1) + " ATR，" + (dir === "BUY" ? "上去" : "下去") + "空间小", -1]);
  }
  /* 3) volatility */
  volLine();
  let lvl = pts >= 4 ? "高" : pts >= 2 ? "中" : "低";
  if (lvl === "高" && !(have && same.length === 3 && !ctxOpp.length)) lvl = "中";   /* 高 only when M5/H1/H4 agree and D1/W1 are not against */
  return {lvl, why: why.slice(0, 3)};
}
function confRow9(m, r) {
  if (!r || (!r.tfs && !r.conf)) return "";
  const c = conf9(m, r), k = c.lvl === "高" ? 3 : c.lvl === "中" ? 2 : 1, tone = k === 3 ? "u" : k === 2 ? "n" : "l";
  return '<div class="cf9"><div class="ch9"><span>信心度</span><b class="' + tone + '">' + c.lvl + '</b><span class="cm9" aria-hidden="true">' + [1, 2, 3].map(i => '<i class="' + (i <= k ? tone : "") + '" style="--d:' + (i * 120) + 'ms"></i>').join("") + '</span></div>' +
    (c.why.length ? '<ul class="cw9">' + c.why.map(([t, g]) => '<li class="' + (g > 0 ? "g" : g < 0 ? "b" : "m") + '">' + esc(t) + '</li>').join("") + '</ul>' : '') + '</div>';
}

/* ---------- 基本面 (owner only): server sends r.fund; calendar and news fall back to the snapshot; anything else shows 暂无数据 ---------- */
function ccy9(sym) {
  const s0 = String(sym || "").toUpperCase();
  if (/^[A-Z]{6}$/.test(s0) && !/^(XAU|XAG|BTC|ETH|XRP|SOL|LTC)/.test(s0)) return [s0.slice(0, 3), s0.slice(3)];
  return ["USD"];
}
const CB9 = {USD: "美联储", EUR: "欧洲央行", GBP: "英国央行", JPY: "日本央行", AUD: "澳洲联储", NZD: "新西兰联储", CAD: "加拿大央行", CHF: "瑞士央行"};
function bias9(v) { v = String(v || ""); return /BUY|多|bull|up/i.test(v) ? ["偏多", "up"] : /SELL|空|bear|down/i.test(v) ? ["偏空", "dn"] : ["中性", "fl"]; }
function left9(ts) { const d = ts - nowS(); if (d <= 0) return "已公布"; const dd = Math.floor(d / 86400), h = Math.floor(d % 86400 / 3600), mm = Math.floor(d % 3600 / 60);
  return dd ? dd + " 天 " + h + " 小时后" : h ? h + " 小时 " + mm + " 分后" : mm + " 分后"; }
function fundData9(m, r) {
  const F = Object.assign({}, r.fund || {}), cs = ccy9(m.sym), now = nowS();
  if (!Array.isArray(F.cal)) F.cal = (D.cal || []).filter(e => e.ts > now && cs.includes(e.c) && /high|medium/.test(e.imp || "")).sort((a, b) => a.ts - b.ts).slice(0, 4);
  if (!Array.isArray(F.news)) F.news = (D.news || []).filter(n => n.ts > now - 86400 && (n.tags || []).includes(m.sym)).slice(0, 3);
  return F;
}
function fundRow9(m, r) {
  if (!r || !r.ok) return "";
  const F = fundData9(m, r), cs = ccy9(m.sym), none = '<p class="nd9">暂无数据</p>';
  const tech = {BUY: ["偏多", "up"], SELL: ["偏空", "dn"]}[r.dir] || ["不明确", "fl"], cf = (r.tfs || r.conf) ? conf9(m, r).lvl : null;
  const fb = F.sum && F.sum.bias != null ? bias9(F.sum.bias) : null;
  const clash = fb && tech[1] !== "fl" && fb[1] !== "fl" && fb[1] !== tech[1];
  let h = '<div class="fd9"><div class="fh9"><b>基本面</b>' + (F.sample ? '<i class="smp9">示例</i>' : '') + '</div>' +
    '<div class="sm9"><span><small>技术面</small><b class="' + tech[1] + '">' + tech[0] + '</b></span>' + (cf ? '<span><small>信心度</small><b class="' + (cf === "高" ? "up" : cf === "中" ? "amb" : "fl") + '">' + cf + '</b></span>' : '') +
    '<span><small>基本面</small><b class="' + (fb ? fb[1] : "fl") + '">' + (fb ? fb[0] : "暂无") + '</b></span></div>' +
    (F.sum && F.sum.why ? '<p class="fs9' + (clash ? " cx" : "") + '">' + (clash ? '<b>技术面和基本面相反：</b>' : '') + esc(F.sum.why) + '</p>' : (clash ? '<p class="fs9 cx"><b>技术面和基本面相反</b>，仓位要轻，等两边站到一起。</p>' : ''));
  /* 1) upcoming data */
  const cal = F.cal.length ? '<div class="fl9">' + F.cal.map(e => '<div class="ev9' + (/high/.test(e.imp || "") ? " hi" : "") + '"><div><b>' + esc((e.c ? e.c + " " : "") + calZh8(e.title || "")) + '</b><small>' + esc(when(e.ts)) + ' · ' + esc(left9(e.ts)) + '</small></div><span>预期 <b>' + esc(e.f || "—") + '</b><br>上次 ' + esc(e.p || "—") + '</span></div>').join("") + '</div>' : none;
  /* 2) news */
  const nw = F.news.length ? '<div class="fl9">' + F.news.map(n => { const b = n.bias != null ? bias9(n.bias) : null;
    return '<div class="nw9"><p>' + esc(n.title || "") + '</p><small>' + esc((n.src ? n.src + " · " : "") + (n.ts ? when(n.ts) : "")) + '</small>' + (b ? '<div class="jg9"><i class="' + b[1] + '">' + b[0] + '</i>' + (n.why ? esc(n.why) : '') + '</div>' : '<div class="jg9"><i class="fl">暂无判断</i></div>') + '</div>'; }).join("") + '</div>' : none;
  /* 3) central banks */
  const cbs = Array.isArray(F.cb) && F.cb.length ? F.cb : null;
  let cbH = none;
  if (cbs) {
    cbH = '<div class="cb9">' + cbs.map(c => { const st = String(c.stance || ""), cl = /鹰|hawk/i.test(st) ? "up" : /鸽|dove/i.test(st) ? "dn" : "fl";
      return '<span><small>' + esc(c.bank || CB9[c.c] || c.c || "") + '</small><b>' + (num(c.rate) ? c.rate.toFixed(2) + "%" : "—") + '</b><i class="' + cl + '">' + esc(st || "—") + '</i></span>'; }).join("") + '</div>';
    if (cbs.length === 2 && num(cbs[0].rate) && num(cbs[1].rate)) { const df = cbs[0].rate - cbs[1].rate; cbH += '<p class="fn9">利率差 ' + (df >= 0 ? "+" : "") + df.toFixed(2) + '%（' + esc(cs[0]) + ' 减 ' + esc(cs[1]) + '）' + (F.cb_note ? '，' + esc(F.cb_note) : '') + '</p>'; }
    else if (F.cb_note) cbH += '<p class="fn9">' + esc(F.cb_note) + '</p>';
  }
  /* 4) related markets */
  const rel = Array.isArray(F.rel) && F.rel.length ? '<div class="rl9">' + F.rel.map(x => { const d = String(x.dir || ""), cl = /up|涨|升/.test(d) ? "up" : /down|跌|降/.test(d) ? "dn" : "fl", tx = cl === "up" ? "上涨" : cl === "dn" ? "下跌" : "持平";
      return '<span><small>' + esc(x.name || x.k || "") + '</small><b class="' + cl + '">' + tx + '</b>' + (x.chg != null ? '<em>' + esc(String(x.chg)) + '</em>' : '') + '</span>'; }).join("") + '</div>' + (F.rel_note ? '<p class="fn9">' + esc(F.rel_note) + '</p>' : '') : none;
  const sec = (t, sub, body, open) => '<details class="fx9"' + (open ? " open" : "") + '><summary><b>' + t + '</b><span>' + sub + '</span><svg class="ic" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></summary><div>' + body + '</div></details>';
  h += sec("接下来的重要数据", F.cal.length ? F.cal.length + " 个" + (F.cal.some(e => /high/.test(e.imp || "")) ? " · 有高影响" : "") : "暂无数据", cal, true) +
    sec("相关新闻", F.news.length ? "最近 24 小时 " + F.news.length + " 条" : "暂无数据", nw) +
    sec("央行和利率", cbs ? cbs.map(c => c.bank || CB9[c.c] || c.c).join(" / ") : "暂无数据", cbH) +
    sec("关联市场", Array.isArray(F.rel) && F.rel.length ? F.rel.map(x => x.name || x.k).join("、") : "暂无数据", rel) + '</div>';
  return h;
}
function demoFund8(m, a) {   /* preview only, labelled 示例 */
  const cs = ccy9(m.sym), now = nowS(), day = 86400;
  const t = (dd, hh, mm) => { const d0 = new Date((now + 8 * 3600) * 1000), mon = Math.floor((now + 8 * 3600) / day) * day - ((d0.getUTCDay() + 6) % 7) * day - 8 * 3600; return mon + 7 * day + dd * day + hh * 3600 + mm * 60; };
  const EV = {USD: [[0, 23, 0, "high", "ISM Manufacturing PMI", "48.6", "48.2"], [2, 21, 30, "medium", "Unemployment Claims", "224K", "221K"], [3, 3, 0, "high", "FOMC Meeting Minutes", "", ""], [4, 21, 30, "high", "Non-Farm Employment Change", "55K", "64K"]],
    EUR: [[1, 18, 0, "high", "CPI y/y", "2.1%", "2.1%"]], GBP: [[2, 15, 0, "medium", "GDP m/m", "0.1%", "-0.1%"]], JPY: [[0, 7, 30, "high", "Tokyo Core CPI y/y", "2.6%", "2.8%"]],
    AUD: [[1, 8, 30, "high", "Employment Change", "20.5K", "42.2K"]], CAD: [[4, 21, 30, "high", "Employment Change", "10.0K", "53.6K"]], CHF: [], NZD: []};
  const cal = [].concat(...cs.map(c => (EV[c] || []).map(x => ({ts: t(x[0], x[1], x[2]), c, imp: x[3], title: x[4], f: x[5], p: x[6]})))).sort((x, y) => x.ts - y.ts).slice(0, 4);
  const NW = {
    metal: [["美联储官员称明年降息步伐放慢，美元周线收高", "偏空", "降息预期降温，压着金价"], ["央行购金需求维持高位，年内累计创新高", "偏多", "长线买盘还在"], ["地缘局势缓和，避险需求回落", "偏空", "避险资金流出"]],
    crypto: [["比特币现货 ETF 本周净流出", "偏空", "资金在撤"], ["美股科技股反弹，风险偏好回升", "偏多", "跟着风险资产走"], ["监管机构下周听证，市场观望", "中性", "消息落地前难有方向"]],
    fx: null,
    index: [["科技股财报季前资金回流", "偏多", "财报预期好"], ["美债收益率回落，估值压力减轻", "偏多", "利率降对成长股有利"], ["年底前流动性变薄", "中性", "波动可能放大"]],
    energy: [["OPEC+ 维持减产，但需求预期下调", "偏空", "需求担心大过减产"], ["美国原油库存意外下降", "偏多", "短线有支撑"], ["中东局势平稳", "中性", "没有新的供给冲击"]]};
  const FXN = {USD: ["美联储会后美元周线收高，市场下调明年降息次数", "美元"], EUR: ["欧元区 PMI 好于预期，欧洲央行官员称不急着再降息", "欧元"], GBP: ["英国通胀回落，市场押注英国央行明年初降息", "英镑"],
    JPY: ["日本央行加息后日元先涨后跌，官员暗示还会再加", "日元"], AUD: ["澳洲就业数据强，澳洲联储维持利率不变", "澳元"], CAD: ["油价回落拖累加元，加拿大央行按兵不动", "加元"], CHF: ["瑞士央行维持零利率", "瑞郎"], NZD: ["新西兰联储降息后纽元走弱", "纽元"]};
  const fxBias = (c, i) => { const good = {USD: 1, EUR: 1, GBP: -1, JPY: 0, AUD: 1, CAD: -1, CHF: 0, NZD: -1}[c] || 0, sign = i === 0 ? good : -good;
    return [sign > 0 ? "偏多" : sign < 0 ? "偏空" : "中性", (good > 0 ? FXN[c][1] + "有支撑" : good < 0 ? FXN[c][1] + "承压" : FXN[c][1] + "方向未定") + (sign !== good && good ? "，对 " + m.sym + " 是反方向" : "")]; };
  if (m.cls === "fx") NW.fx = cs.map((c, i) => FXN[c] ? [FXN[c][0]].concat(fxBias(c, i)) : null).filter(Boolean).concat([["年底前流动性变薄，外汇波动可能放大", "中性", "仓位要轻"]]).slice(0, 3);
  const news = (NW[m.cls] || NW.index).map((x, i) => ({ts: now - 3600 * (3 + i * 6), title: x[0], src: "示例来源", bias: x[1], why: x[2]}));
  const RATE = {USD: [3.75, "中性偏鸽"], EUR: [2.0, "中性"], GBP: [3.75, "偏鸽"], JPY: [0.75, "偏鹰"], AUD: [3.6, "中性"], CAD: [2.25, "中性"], CHF: [0, "偏鸽"], NZD: [2.25, "偏鸽"]};
  const cb = cs.map(c => ({c, bank: CB9[c], rate: (RATE[c] || [null])[0], stance: (RATE[c] || [null, "—"])[1]}));
  const mkp = s0 => { const x = mk(s0); return x && num(x.chg) ? x.chg : null; };
  const oil = mkp("USOUSD"), nas = mkp("NAS100"), dxyChg = -0.18, y10 = -0.04;
  const rel = [{k: "DXY", name: "美元指数", dir: dxyChg < 0 ? "down" : "up", chg: (dxyChg >= 0 ? "+" : "") + dxyChg.toFixed(2) + "%"}, {k: "US10Y", name: "美债 10 年", dir: y10 < 0 ? "down" : "up", chg: "4.12%"},
    {k: "OIL", name: "原油", dir: oil == null ? "flat" : oil >= 0 ? "up" : "down", chg: oil == null ? null : (oil >= 0 ? "+" : "") + oil.toFixed(2) + "%"}, {k: "NAS100", name: "纳指", dir: nas == null ? "flat" : nas >= 0 ? "up" : "down", chg: nas == null ? null : (nas >= 0 ? "+" : "") + nas.toFixed(2) + "%"}];
  let score = 0, note = "";
  if (m.cls === "metal") { score = 1; note = "美元走弱、收益率下跌，对" + (m.zh || "金属") + "有利。"; }
  else if (m.cls === "crypto") { score = nas != null && nas >= 0 ? 1 : -1; note = "纳指" + (nas != null && nas >= 0 ? "走强，风险偏好回升，对加密有利。" : "走弱，风险偏好下降，对加密不利。"); }
  else if (m.cls === "index") { score = 1; note = "收益率下跌，估值压力减轻，对股指有利。"; }
  else if (m.cls === "energy") { score = 0; note = "美元走弱对原油略有支撑，但需求担心还在。"; }
  else if (cs[1] === "USD") { score = 1; note = "美元走弱，对 " + cs[0] + " 有利。"; }
  else if (cs[0] === "USD") { score = -1; note = "美元走弱、收益率下跌，对 " + m.sym + " 不利。"; }
  else { score = 0; note = "美元方向对这个交叉盘影响不大。"; }
  const nb = news.reduce((s1, n) => s1 + (n.bias === "偏多" ? 1 : n.bias === "偏空" ? -1 : 0), 0);
  let cbS = 0, cbNote = "";
  if (cb.length === 2 && num(cb[0].rate) && num(cb[1].rate)) { const df = cb[0].rate - cb[1].rate; cbS = df > 0.5 ? 1 : df < -0.5 ? -1 : 0; cbNote = df > 0 ? "利率差对 " + cs[0] + " 有利" : df < 0 ? "利率差对 " + cs[1] + " 有利" : "利率差不大"; }
  else if (cb.length === 1) { cbS = m.cls === "metal" ? 1 : m.cls === "crypto" ? -1 : 0; }
  if (cb.length === 1) cbNote = m.cls === "metal" ? "美联储偏鸽对金价有利" : m.cls === "crypto" ? "美联储降息慢，资金面偏紧" : "美联储立场中性偏鸽";
  const tot = score + cbS + (nb > 0 ? 1 : nb < 0 ? -1 : 0), bias = tot >= 1 ? "BUY" : tot <= -1 ? "SELL" : "NEUTRAL";
  const parts = [note.replace(/。$/, ""), cbNote, nb > 0 ? "新闻偏多" : nb < 0 ? "新闻偏空" : "新闻没有明显方向"].filter(Boolean);
  const nx = cal.find(e => e.imp === "high");
  const why = parts.join("，") + "。" + (nx ? "留意 " + when(nx.ts) + " 的 " + nx.c + " " + calZh8(nx.title) + "。" : "");
  return {sample: true, sum: {bias, why}, cal, news, cb, cb_note: cb.length === 2 ? cbNote : "", rel, rel_note: note};
}

/* ---------- VPS patch cards9 (2026-12-22, boss): 想看哪一部分 = 关键价位 / 进场思路 / 今天重要数据和新闻 / 多周期方向.
   Every number comes from GET /api/card (MT5 via the server, same code as /analyze and 截图分析); the server's 思路
   text passed its number check. No API or no MT5 data = no numbers. ---------- */
const C9 = [["lv", "layers", "关键价位（支撑、阻力）"], ["plan", "sig", "进场思路（低、中、高风险）"], ["news", "cal", "今天重要数据和新闻"], ["tf", "chart", "多周期方向"]];
const C9R = {};
let C9N = 0, C9BUSY = false;
const C9HOW = {l: ["低风险", "等价格回到#才进，止损最小，但可能等不到。"], m: ["中风险", "价格回到进场区就进，AI CORE 建议这个。"], h: ["高风险", "现价直接进，不等回踩，一回调就容易先亏。"]};
const C9TF = ["M1", "M5", "M15", "M30", "H1", "H4", "D1", "W1", "MN"];
function opts9(m) { return C9.map(x => '<button data-c9="' + x[0] + '|' + esc(m.sym) + '">' + ic(x[1]) + x[2] + '</button>').join(""); }
function css9() {
  if (document.getElementById("c9css")) return;
  const s = document.createElement("style"); s.id = "c9css";
  s.textContent = ".c9w{display:flex;gap:8px;align-items:center;font-size:13px;color:var(--mut);padding:6px 0}" +
    ".c9s{font-size:11px;color:var(--mut);margin:-4px 0 8px}" +
    ".c9t{margin:0;font-size:14px;line-height:1.6;color:var(--ink)}" +
    ".c9n{margin-top:12px;font-size:12px;color:var(--mut);border:1px dashed var(--ln);border-radius:10px;padding:8px 10px}" +
    ".c9e{margin-top:12px;font-size:11px;color:var(--mut)}" +
    ".c9l{border:1px solid var(--ln);border-radius:12px;overflow:hidden}" +
    ".c9l>div{display:grid;grid-template-columns:8px 1fr auto auto;gap:8px;align-items:center;padding:8px 12px}" +
    ".c9l>div+div{border-top:1px solid var(--ln)}" +
    ".c9l i{width:8px;height:8px;border-radius:50%;background:var(--mut)}" +
    ".c9l span{font-size:12px;color:var(--mut)}.c9l em{font-style:normal;font-size:11px;color:var(--mut)}" +
    ".c9l b{font:600 14px var(--mono);text-align:right;min-width:92px;color:var(--ink)}" +
    ".c9l .q-rs i{background:#5fe3cf}.c9l .q-sp i{background:#8fb4ff}.c9l .q-tp i{background:var(--up)}.c9l .q-tp b{color:var(--up)}" +
    ".c9l .q-st i{background:var(--dn)}.c9l .q-st b{color:var(--dn)}" +
    ".c9l .q-en i,.c9l .q-nw i{background:var(--gold);box-shadow:0 0 6px var(--gold)}.c9l .q-en b,.c9l .q-nw b{color:var(--gold)}" +
    ".c9l .q-en,.c9l .q-nw{background:linear-gradient(90deg,rgba(212,175,55,.12),transparent)}" +
    ".c9k{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:10px 0 0}" +
    ".c9k button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:48px;border-radius:12px;border:1px solid var(--ln);background:var(--p2);color:var(--ink);font:inherit;cursor:pointer}" +
    ".c9k button b{font-size:13px;font-weight:600}.c9k button small{font:10px var(--mono);color:var(--mut);white-space:nowrap}" +
    ".c9k .l b{color:#8fb4ff}.c9k .h b{color:#f87171}" +
    ".c9k button.on{border-color:var(--gold);background:rgba(212,175,55,.1);box-shadow:0 0 0 1px rgba(212,175,55,.35) inset}.c9k button.on b{color:var(--gold)}" +
    ".c9h{margin:8px 0 10px;font-size:12px;color:#c4ccd8;line-height:1.5}" +
    ".c9d{padding:10px 12px;border-radius:12px;border:1px solid var(--ln);background:var(--p2)}" +
    ".c9d b{display:block;font-size:15px;margin-bottom:2px}.c9d p{margin:0;font-size:13px;line-height:1.55;color:#c4ccd8}" +
    ".c9d.up{border-color:rgba(34,197,94,.35)}.c9d.up b{color:var(--up)}.c9d.dn{border-color:rgba(239,68,68,.35)}.c9d.dn b{color:var(--dn)}" +
    ".c9d.fl{border-color:rgba(245,158,11,.35)}.c9d.fl b{color:var(--amb)}" +
    ".c9f{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:4px}" +
    ".c9f span{display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 0;border-radius:10px;background:var(--p2);border:1px solid var(--ln)}" +
    ".c9f small{font:10px var(--mono);color:var(--mut)}.c9f i{font-style:normal;font-size:12px;font-weight:600;color:var(--fl)}" +
    ".c9f i.up{color:var(--up)}.c9f i.dn{color:var(--dn)}" +
    ".c9r{display:flex;gap:8px;font-size:13px;line-height:1.5;padding:6px 0}.c9r+.c9r{border-top:1px solid var(--ln)}" +
    ".c9r time{flex:none;min-width:84px;font:12px var(--mono);color:var(--mut)}.c9r b{font-weight:600}.c9r small{display:block;color:var(--mut);font-size:11px}" +
    ".c9r .hi{color:var(--dn)}.c9r .md{color:var(--amb)}.c9r.done{opacity:.6}";
  document.head.appendChild(s);
}
function head9(k, m, sym) {
  const x = C9.find(c => c[0] === k);
  return '<div class="dk"><span class="oi">' + ic(x[1]) + '</span><div><b>' + x[2] + '</b><small>' + esc((m && m.zh) || "") + '</small></div><span class="dsym">' + esc(sym) + '</span></div>';
}
async function card9(k, sym) {
  if (!C9.some(c => c[0] === k)) return;
  if (C9BUSY) { toast("上一张卡还在读数据。"); return; }
  css9(); const m = mk(sym);
  const box = add(head9(k, m, sym) + '<div class="c9w"><span class="spn"></span>正在读 MT5 实时数据…</div>', "dp2");
  let r;
  if (!hasApi()) r = {ok: false, code: "noapi"};
  else { C9BUSY = true; try { r = await api("/api/card?sym=" + encodeURIComponent(sym) + "&k=" + k, {wait: 75000}); } finally { C9BUSY = false; } }
  box.innerHTML = head9(k, m, sym) + body9(k, r || {}, sym);
}
function nod9(r) {
  const why = r.code === "dq" ? "现在没有可靠的 MT5 实时数据（" + esc(r.dqzh || r.dq || "状态不明") + "），这张卡不给数字。数据恢复后再点一次。"
    : r.code === "nodata" ? "MT5 数据里没有这个品种的价格和关键位，算不出来。"
    : r.code === "noapi" ? "这里连不上电脑上的 AI CORE，没有 MT5 实时数据，不给数字。"
    : esc(r.err || "这次没读到数据，再点一次。");
  return '<div class="empty">' + why + '</div>';
}
function st9(r) {
  return '<div class="c9s">' + (r.k === "news" ? "经济日历和新闻源" : "MT5 " + (r.closed ? "休市 · 最后收盘数据，不是实时" : esc(r.dqzh || "实时"))) +
    (r.ts && r.k !== "news" ? " · 数据时间 " + esc(when(r.ts)) : "") + (r.sid ? " · 快照 " + esc(r.sid) : "") + '</div>';
}
function th9(r) {
  if (r.think) return '<div class="dlab">思路</div><p class="c9t">' + esc(r.think) + '</p>';
  return '<div class="c9n">' + (r.think_off === "check" ? "这次的思路没通过数字检查，只给 MT5 数字。" : r.think_off === "no_credit" ? "AI CORE 的额度用完了，只给 MT5 数字。" : "这次没写成思路，只给数字。") + '</div>';
}
function row9(cls, n, e, v) { return '<div class="' + cls + '"><i></i><span>' + n + '</span><em>' + e + '</em><b>' + v + '</b></div>'; }
function body9(k, r, sym) {
  if (!r.ok) return nod9(r);
  const d = num(r.d) ? r.d : 2, ft = v => f(v, d), pt = v => pts6(sym, d, Math.abs(v));
  let h = st9(r);
  if (k === "lv") {
    const res = (r.res || []).slice().reverse(), sup = r.sup || [];
    h += '<div class="c9l">' + res.map(x => row9("q-rs", "阻力 · " + esc(x.name), "+" + pt(x.v - r.price) + " 点", ft(x.v))).join("") +
      row9("q-nw", r.closed ? "最后收盘价" : "现在", "", ft(r.price)) +
      sup.map(x => row9("q-sp", "支撑 · " + esc(x.name), "-" + pt(r.price - x.v) + " 点", ft(x.v))).join("") + '</div>' +
      (num(r.atr) ? '<div class="c9s" style="margin:8px 0 0">日线 ATR ' + ft(r.atr) + '，表示平时一天大约走这么多。</div>' : "");
  } else if (k === "plan") {
    const P9 = r.plan || {}, dir = P9.dir, id = "c9p" + (++C9N), R = {d, dir, sup: P9.sup, res: P9.res, sym};
    ["l", "m", "h"].forEach(x => { const o = P9[x]; if (o) R[x] = Object.assign({}, o, {risk: Math.abs(o.entry - o.stop), lbl: C9HOW[x][0], how: C9HOW[x][1].replace("#", dir === "BUY" ? "支撑" : "阻力")}); });
    if (!R.l || !R.m || !R.h) return h + nod9({code: "nodata"});
    C9R[id] = R;
    h += '<div class="c9d ' + (r.clear ? (dir === "BUY" ? "up" : "dn") : "fl") + '"><b>' + (r.clear ? (dir === "BUY" ? "偏多：等回踩做多" : "偏空：等反弹做空") : "方向不明确，先观望") + '</b><p>' +
      esc(r.why || "") + (r.clear ? "" : "。下面是按 ENGINE 偏向（" + (dir === "BUY" ? "多" : "空") + "）的示意，不建议现在进。") + '</p></div>' +
      '<div class="c9k" id="' + id + '">' + ["l", "m", "h"].map(x => '<button data-rk9="' + id + '|' + x + '" class="' + x + (x === "m" ? " on" : "") + '"><b>' + R[x].lbl + '</b><small>' + (R[x].zone ? ft(R[x].zone[0]) + "–" + ft(R[x].zone[1]) : ft(R[x].entry)) + '</small></button>').join("") + '</div>' +
      '<p class="c9h" id="' + id + 'h">' + R.m.how + '</p><div class="c9l" id="' + id + 'l">' + lad9(R, "m") + '</div>';
  } else if (k === "news") {
    const C = r.cal || [], N = r.news || [];
    h += '<div class="dlab">今天的重要数据（马来西亚时间）</div>' + (C.length ? C.map(e => '<div class="c9r' + (e.done ? " done" : "") + '"><time>' + esc(e.time_myt.split(" ").pop()) + '</time><div><b class="' + (e.imp === "高" ? "hi" : "md") + '">' + esc(e.imp) + '</b> ' + esc(e.ccy + " " + e.title) +
      '<small>' + [e.actual ? "公布 " + esc(e.actual) : "", e.forecast ? "预期 " + esc(e.forecast) : "", e.previous ? "前值 " + esc(e.previous) : "", e.done && !e.actual ? "已过公布时间" : ""].filter(Boolean).join(" · ") + '</small></div></div>').join("") : '<div class="empty">今天没有中、高影响的数据。</div>') +
      '<div class="dlab">相关新闻</div>' + (N.length ? N.map(n => '<div class="c9r"><time>' + esc(ago(n.ts)) + '</time><div>' + esc(n.title) + '<small>' + esc(n.src) + (n.direct ? "" : " · 相关货币") + '</small></div></div>').join("") : '<div class="empty">最近没有和 ' + esc(sym) + ' 有关的新闻。</div>');
  } else {
    const T = r.tfs || {}, zh = {BULL: ["多", "up"], BEAR: ["空", "dn"], FLAT: ["震荡", ""]};
    h += '<div class="c9f">' + C9TF.map(t => { const z = zh[T[t]]; return '<span><small>' + t + '</small><i class="' + (z ? z[1] : "") + '">' + (z ? z[0] : "—") + '</i></span>'; }).join("") + '</div>' +
      '<div class="c9d ' + (r.dir === "偏多" ? "up" : r.dir === "偏空" ? "dn" : "fl") + '" style="margin-top:10px"><b>M5 / H1 / H4：' + esc(r.dir) + '</b><p>' + esc(r.why || "") + (r.note ? "。" + esc(r.note) : "") + '</p></div>' +
      (r.ema ? '<div class="c9s" style="margin:8px 0 0">H1 EMA20 ' + ft(r.ema.ema20) + '，EMA50 ' + ft(r.ema.ema50) + '（EMA20 在 EMA50 ' + (r.ema.ema20 > r.ema.ema50 ? "上方" : "下方") + '）。“—”是这个周期还没有数据。</div>' : '<div class="c9s" style="margin:8px 0 0">“—”是这个周期还没有数据。</div>');
  }
  return h + th9(r) + '<div class="c9e">' + (k === "news" ? "日历和新闻来自公开来源" : "数字全部来自 MT5") + '。市场分析，不是交易建议。</div>';
}
function lad9(R, k) {
  const X = R[k], pt = v => pts6(R.sym, R.d, Math.abs(v)), ft = v => f(v, R.d);
  const ent = X.zone ? ft(X.zone[0]) + " – " + ft(X.zone[1]) : ft(X.entry);
  const tp = row9("q-tp", "TP1", "+" + pt(X.tp - X.entry) + " 点 · RR 1:1.5", ft(X.tp)), stp = row9("q-st", "STOP", "-" + pt(X.risk) + " 点", ft(X.stop));
  const rs = row9("q-rs", "阻力", "", ft(R.res)), en = row9("q-en", X.zone ? "进场区" : "进场", "", ent), sp = row9("q-sp", "支撑", "", ft(R.sup));
  return (R.dir === "BUY" ? [rs, tp, en, sp, stp] : [stp, rs, en, sp, tp]).join("");
}
function pick9(v) {
  const [id, k] = String(v).split("|"), R = C9R[id], c = document.getElementById(id); if (!R || !c || !R[k]) return;
  c.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.rk9 === v));
  document.getElementById(id + "h").textContent = R[k].how; document.getElementById(id + "l").innerHTML = lad9(R, k);
}

/* ---------- dash10 (2026-12-24, boss pick "A 仪表盘"): AI CORE answers in the JARVIS tab as a gauge card. Owner only for now;
   members keep aiAnswerOld. Scores: server may send r.dash = {tech, fund, cross} (-100..100, null = UNKNOWN) from the
   multi-agent layer; without it 技术面 = ENGINE composite (SC, 50 = neutral), 基本面 / 跨市场 = UNKNOWN (gray, never invented).
   Inside the gold band (|score| < 24, same as the 62/38 rule) the card stays WAIT. Prices only from the snapshot / /api/analyze. ---------- */
const D10B = 24;
let D10N = 0;
function css10() {
  if (document.getElementById("d10css")) return;
  const s = document.createElement("style"); s.id = "d10css";
  s.textContent = `
@property --a10{syntax:'<angle>';inherits:false;initial-value:0deg}
.dec.d10{padding:2px;border:0;background:conic-gradient(from var(--a10),rgba(212,175,55,.85),rgba(106,166,245,.7),rgba(167,123,255,.6),rgba(212,175,55,.85));animation:fi .4s ease-out both,sp10 7s linear infinite}
@keyframes sp10{to{--a10:360deg}}
.d10i{position:relative;overflow:hidden;border-radius:16px;padding:14px;background:radial-gradient(120% 60% at 50% 0%,#152038 0%,#0a0e16 62%)}
.d10i:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.02) 0 1px,transparent 1px 4px);pointer-events:none}
.d10sc{position:absolute;left:0;right:0;height:70px;background:linear-gradient(180deg,transparent,rgba(106,166,245,.08),transparent);animation:sc10 4.5s ease-in-out infinite;pointer-events:none}
@keyframes sc10{0%{top:-70px}100%{top:100%}}
.d10h{display:flex;align-items:center;gap:10px;margin-bottom:6px;position:relative}
.d10o{width:34px;height:34px;flex:none;border-radius:50%;background:radial-gradient(circle at 35% 35%,#bfe3ff,#3a7bff 45%,#0b1840 75%);box-shadow:0 0 16px rgba(58,123,255,.65);animation:pl10 2.4s ease-in-out infinite}
@keyframes pl10{50%{box-shadow:0 0 26px rgba(106,166,245,.9),0 0 50px rgba(106,166,245,.35)}}
.d10h b{display:block;font-size:15px;letter-spacing:.5px}.d10h small{color:var(--mut);font-size:12px;font-family:var(--mono)}
.d10bd{margin-left:auto;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:700;letter-spacing:.5px;white-space:nowrap}
.d10bd.w{border:1px solid rgba(212,175,55,.6);color:var(--gold);box-shadow:0 0 12px rgba(212,175,55,.3);animation:bl10 2s ease-in-out infinite}
.d10bd.up{border:1px solid rgba(34,197,94,.6);color:#4ade80}.d10bd.dn{border:1px solid rgba(239,68,68,.6);color:#f87171}
@keyframes bl10{50%{box-shadow:0 0 20px rgba(212,175,55,.6)}}
.d10g{display:flex;justify-content:center;margin:2px 0 0;position:relative}.d10g svg{width:240px;max-width:100%;height:auto}
.d10n{transform-origin:115px 115px;transform:rotate(var(--r10));animation:nd10 1.3s cubic-bezier(.2,.9,.25,1.15) both}
@keyframes nd10{from{transform:rotate(-90deg)}}
.d10t{text-align:center;margin-top:-4px;position:relative}.d10t b{font:900 28px/1.1 var(--mono)}.d10t b.up{color:#4ade80}.d10t b.dn{color:#f87171}.d10t b.fl{color:var(--gold)}.d10t b.uk{color:var(--fl)}
.d10t small{display:block;color:var(--mut);font-size:12px;margin-top:2px}
.d10v{font-size:14px;line-height:1.5;margin:10px 0 0;text-align:center;color:#c4ccd8;position:relative}
.d10r{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:12px 0;position:relative}
.d10r div{text-align:center;background:var(--p2);border:1px solid var(--ln);border-radius:12px;padding:8px 2px;font-size:11px;color:var(--mut);animation:fi .5s ease-out both}
.d10r div:nth-child(2){animation-delay:.12s}.d10r div:nth-child(3){animation-delay:.24s}
.d10r b{display:block;font:700 16px/1.3 var(--mono)}.d10r b.up{color:#4ade80}.d10r b.dn{color:#f87171}.d10r b.fl{color:var(--gold)}.d10r b.uk{color:var(--fl);font-size:12px;letter-spacing:.5px;line-height:1.6}.d10r b.lb{font-size:14px;line-height:1.45}.d10r b.lb.fl{color:var(--fl)}.d10r small{display:block;font-size:10px;opacity:.7}
.d10f{display:flex;align-items:center;gap:8px;margin:0 0 12px;padding:8px 10px;border-radius:12px;background:var(--p2);border:1px solid var(--ln);font-size:13px;position:relative}
.d10f b{font-size:12px;border-radius:999px;padding:1px 8px;white-space:nowrap;border:1px solid}
.d10f b.up{color:#4ade80;border-color:rgba(34,197,94,.45)}.d10f b.dn{color:#f87171;border-color:rgba(239,68,68,.45)}.d10f b.fl,.d10f b.uk{color:var(--fl);border-color:var(--ln)}
.d10f span{color:#c4ccd8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.d10s{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;position:relative}
.d10x{border-radius:14px;padding:10px;background:var(--p2);border:1px solid var(--ln);position:relative;overflow:hidden}
.d10x:after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px}
.d10x.L:after{background:var(--up);box-shadow:0 0 12px var(--up)}.d10x.S:after{background:var(--dn);box-shadow:0 0 12px var(--dn)}
.d10x b{font-size:13px}.d10x.L b{color:#4ade80}.d10x.S b{color:#f87171}
.d10x p{margin:4px 0 6px;font-size:12px;color:var(--mut)}
.d10x div{display:flex;justify-content:space-between;gap:4px;font:700 11.5px var(--mono);color:#c4ccd8}
.d10ns{font-size:11px;color:var(--mut);margin:6px 0 0;position:relative}
.d10k{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:12px;position:relative}
.d10k button{min-height:44px;border-radius:10px;font:inherit;font-size:12px;border:1px solid var(--ln);background:var(--p2);color:var(--mut);cursor:pointer}
.d10k button.on{color:#1a1300;background:linear-gradient(90deg,var(--gold),#ffd77a);border:0;font-weight:700;box-shadow:0 0 16px rgba(212,175,55,.45)}
.d10k button:focus-visible,.d10w summary:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.d10w{margin-top:12px;position:relative}
.d10w>summary{list-style:none;display:flex;justify-content:space-between;align-items:center;min-height:44px;padding:0 12px;border-radius:12px;background:var(--p2);border:1px solid rgba(106,166,245,.3);color:var(--lk);font-size:13px;cursor:pointer}
.d10w>summary::-webkit-details-marker{display:none}
.d10w>summary em{font-style:normal;transition:transform .3s}.d10w[open]>summary em{transform:rotate(180deg)}
.d10w[open]>.d10p{animation:fi .45s ease-out both}
.d10p{position:relative;margin-top:12px;padding-left:30px}
.d10p:before{content:"";position:absolute;left:11px;top:6px;bottom:6px;width:2px;background:linear-gradient(180deg,#6aa6f5,#a77bff,var(--gold));box-shadow:0 0 10px rgba(106,166,245,.5)}
.d10q{position:relative;margin-bottom:12px;background:var(--p2);border:1px solid var(--ln);border-radius:14px;padding:10px 12px}
.d10q:last-child{margin-bottom:0}
.d10q>i{position:absolute;left:-30px;top:10px;width:24px;height:24px;border-radius:50%;background:#0a0e16;border:2px solid #6aa6f5;color:#bfe3ff;font:700 12px/20px var(--mono);text-align:center;font-style:normal;box-shadow:0 0 12px rgba(106,166,245,.5)}
.d10q.k>i{border-color:var(--gold);color:var(--gold);box-shadow:0 0 12px rgba(212,175,55,.5)}
.d10q h4{margin:0 0 4px;font-size:14px;display:flex;justify-content:space-between;align-items:center;gap:6px}
.d10q h4 em{font-style:normal;font-size:11px;font-weight:700;border-radius:999px;padding:2px 8px;white-space:nowrap}
.d10q h4 em.up{background:rgba(34,197,94,.14);color:#4ade80}.d10q h4 em.dn{background:rgba(239,68,68,.14);color:#f87171}.d10q h4 em.fl{background:rgba(148,163,184,.14);color:#c9d2e3}.d10q h4 em.w{background:rgba(212,175,55,.14);color:var(--gold)}
.d10q p{margin:0;font-size:13px;color:#c4ccd8;line-height:1.55}
.d10kv{display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:5px 0;border-top:1px solid var(--ln);margin-top:6px}
.d10kv span:last-child{font-family:var(--mono);text-align:right}.d10kv .up{color:#4ade80}.d10kv .dn{color:#f87171}.d10kv .uk{color:var(--fl)}
.d10tf{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin-top:8px}
.d10tf span{text-align:center;padding:6px 0;border-radius:10px;background:#0a0e16;border:1px solid var(--ln);font:10px var(--mono);color:var(--mut)}
.d10tf i{display:block;width:8px;height:8px;border-radius:50%;margin:0 auto 4px;background:var(--fl)}
.d10tf i.u{background:var(--up);box-shadow:0 0 8px var(--up)}.d10tf i.d{background:var(--dn);box-shadow:0 0 8px var(--dn)}
.d10fm{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:8px}
.d10fm div{background:#0a0e16;border:1px solid var(--ln);border-radius:10px;padding:6px 8px}
.d10fm small{display:block;color:var(--mut);font-size:11px}.d10fm b{font:700 13px var(--mono)}.d10fm b.uk{color:var(--fl);font-size:11px;letter-spacing:.5px}
.d10fm em{font-style:normal;font-size:11px;margin-left:4px}.d10fm em.up{color:#4ade80}.d10fm em.dn{color:#f87171}.d10fm em.fl{color:var(--mut)}
.d10ev{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;padding:6px 0;border-top:1px solid var(--ln)}
.d10ev em{font-style:normal;color:var(--gold);border:1px solid rgba(212,175,55,.35);border-radius:999px;padding:1px 8px;font-size:11px;white-space:nowrap}
.d10ev.hi span:first-child{color:#fca5a5}
.d10sub{font-size:12px;color:var(--mut);margin:10px 0 2px}
.d10br{display:flex;gap:3px;margin:8px 0 4px}.d10br i{flex:1;height:6px;border-radius:3px;background:#212b3a}.d10br i.y{background:var(--gold);box-shadow:0 0 8px rgba(212,175,55,.55)}
.d10bc{display:flex;justify-content:space-between;font-size:12px;color:var(--mut)}
.d10tx{font-size:13px;line-height:1.65;color:#c4ccd8}.d10tx h5{margin:10px 0 2px;font-size:13px;color:var(--ink)}.d10tx h5:first-child{margin-top:0}.d10tx p{margin:0 0 6px}.d10tx ul{margin:0 0 6px;padding-left:18px}
.d10ft{margin-top:10px;font-size:11px;color:var(--mut);position:relative}
@media(prefers-reduced-motion:reduce){.dec.d10,.d10sc,.d10o,.d10bd.w,.d10n,.d10r div,.d10w[open]>.d10p{animation:none}}
`;
  document.head.appendChild(s);
}
/* Claude text: drop the debug line, the 参考卡 line and anything about /ask; turn **x** into bold; split into titled parts */
function clean10(t) {
  const L = String(t || "").split(/\r?\n/).filter(x => !/^\s*[（(]\s*claude\s*[，,].*[)）]\s*$/i.test(x) && !/^\s*参考卡\s*[:：]/.test(x) && !/\/ask\b/.test(x));
  const parts = []; let cur = {h: "", l: []};
  L.forEach(x => { const h = /^\s*(?:#{1,4}\s*)?\*\*([^*]{1,20})\*\*\s*[:：]?\s*$/.exec(x) || /^\s*#{1,4}\s+(.{1,20})$/.exec(x);
    if (h) { if (cur.h || cur.l.some(y => y.trim())) parts.push(cur); cur = {h: h[1].trim(), l: []}; } else cur.l.push(x); });
  if (cur.h || cur.l.some(y => y.trim())) parts.push(cur);
  return parts.map(p => ({h: p.h, l: p.l.map(y => y.replace(/\*\*/g, "").replace(/^\s*[-•·]\s+/, "• ").trim()).filter(Boolean)}));
}
function txt10(parts) {
  return parts.map(p => (p.h ? '<h5>' + esc(p.h) + '</h5>' : '') + p.l.map(y => /^• /.test(y) ? '<p>' + esc(y) + '</p>' : '<p>' + esc(y) + '</p>').join("")).join("");
}
function verdict10(parts, r) {
  if (r.view && r.view.why) return String(r.view.why);
  const p = parts.find(x => /小结|结论|总结|判断/.test(x.h)) || null; if (!p || !p.l.length) return "";
  const s = (p.l.join("").match(/^[^。！？]*[。！？]?/) || [""])[0]; return s.length > 60 ? s.slice(0, 58) + "…" : s;
}
function sc10(v) { if (v == null || v === "" || /UNKNOWN/i.test(String(v))) return null; const n = Number(v); return isFinite(n) ? clamp(-100, Math.round(n), 100) : null; }
function tone10(v) { return v == null ? "uk" : v >= D10B ? "up" : v <= -D10B ? "dn" : "fl"; }
function scores10(m, r, A) {
  const S = (r && r.dash) || (A && A.dash) || {};
  let tech = sc10(S.tech); const techSrc = tech != null ? "agent" : "ENGINE";
  if (tech == null && m && (m.eng || m.bias)) tech = Math.round((SC(m) - 50) * 2);
  const fund = sc10(S.fund), cross = sc10(S.cross);
  const have = [tech, fund, cross].filter(v => v != null);
  const tot = sc10(S.total) != null ? sc10(S.total) : have.length ? Math.round(have.reduce((a, b) => a + b, 0) / have.length) : null;
  return {tech, fund, cross, tot, n: have.length, techSrc};
}
function gauge10(tot) {
  const cx = 115, cy = 115, R = 95, ang = v => v * 0.9 * Math.PI / 180, pt = v => [cx + R * Math.sin(ang(v)), cy - R * Math.cos(ang(v))];
  const [bx1, by1] = pt(-D10B), [bx2, by2] = pt(D10B), rot = tot == null ? 0 : tot * 0.9;
  return '<svg viewBox="0 0 230 132" role="img" aria-label="' + (tot == null ? "综合倾向 UNKNOWN" : "综合倾向 " + tot) + '"><defs><linearGradient id="g10" x1="0" x2="1"><stop offset="0" stop-color="#ef4444"/><stop offset=".5" stop-color="#94a3b8"/><stop offset="1" stop-color="#22c55e"/></linearGradient></defs>' +
    '<path d="M20 115 A95 95 0 0 1 210 115" fill="none" stroke="#1b2433" stroke-width="14" stroke-linecap="round"/>' +
    '<path d="M20 115 A95 95 0 0 1 210 115" fill="none" stroke="url(#g10)" stroke-width="6" stroke-linecap="round"' + (tot == null ? ' opacity=".35"' : '') + '/>' +
    '<path d="M' + bx1.toFixed(1) + ' ' + by1.toFixed(1) + ' A95 95 0 0 1 ' + bx2.toFixed(1) + ' ' + by2.toFixed(1) + '" fill="none" stroke="#d4af37" stroke-width="14" stroke-opacity=".2"/>' +
    (tot == null ? '' : '<g class="d10n" style="--r10:' + rot.toFixed(1) + 'deg"><line x1="115" y1="115" x2="115" y2="34" stroke="#e8edf5" stroke-width="3" stroke-linecap="round"/></g>') +
    '<circle cx="115" cy="115" r="7" fill="#d4af37"/><text x="12" y="130" fill="#8592a6" font-size="11">空</text><text x="208" y="130" fill="#8592a6" font-size="11">多</text></svg>';
}
function lv10(A, m) {   /* nearest first; /api/analyze first, the snapshot levels as fallback */
  const p = P(m), v = a => (Array.isArray(a) ? a : []).map(x => num(x) ? {v: x, why: ""} : x && num(x.v) ? {v: x.v, why: x.why || ""} : null).filter(Boolean);
  let sup = A ? v(A.sup) : [], res = A ? v(A.res) : [];
  if ((!sup.length || !res.length) && num(p)) { const rows = lvRows(m);
    if (!res.length) res = rows.filter(x => x[0] > p).reverse().map(x => ({v: x[0], why: x[1]}));
    if (!sup.length) sup = rows.filter(x => x[0] < p).map(x => ({v: x[0], why: x[1]})); }
  return {sup, res, p};
}
function tfs10(A, m) {
  const T = A && A.tfs ? tfMap9(A.tfs) : {}, bz = {BULL: "多", BEAR: "空", FLAT: "震荡"};
  ["M5", "H1", "H4", "D1"].forEach(k => { if (!T[k] && m.bias && m.bias[k]) T[k] = bz[m.bias[k]] || "震荡"; });
  return T;
}
function step10(n, t, chip, cl, body, k) { return '<div class="d10q' + (k ? " k" : "") + '"><i>' + n + '</i><h4>' + t + (chip ? ' <em class="' + cl + '">' + esc(chip) + '</em>' : '') + '</h4>' + body + '</div>'; }
function kv10(a, b, cl) { return '<div class="d10kv"><span>' + a + '</span><span class="' + (cl || "") + '">' + b + '</span></div>'; }
function card10(r, q, m, id) {
  const A0 = loadAna8(m), A = A0 && A0.ok ? A0 : null, ok = dqOk8(m), d = m.d;
  const parts = clean10(r.text), S = scores10(m, r, A), tot = S.tot, inBand = tot == null || Math.abs(tot) < D10B;
  const badge = inBand ? ["WAIT", "w"] : tot > 0 ? ["偏多", "up"] : ["偏空", "dn"];
  const p = P(m), F = A ? fundData9(m, A) : null, fb = F && F.sum && F.sum.bias != null ? bias9(F.sum.bias) : null;
  const L = ok ? lv10(A, m) : {sup: [], res: [], p: null}, s1 = L.sup[0], s2 = L.sup[1], r1 = L.res[0], r2 = L.res[1];
  const ring = (v, t, lbl) => '<div><b class="' + (v == null && lbl ? lbl[1] + " lb" : tone10(v)) + '">' + (v == null ? (lbl ? lbl[0] : "UNKNOWN") : (v > 0 ? "+" : "") + v) + '</b>' + t + (v == null && lbl ? '<small>没有分数</small>' : '') + '</div>';
  const fundTx = fb ? (F.sum.why ? String(F.sum.why).split(/[。；;]/)[0] : "") : "暂无基本面数据";
  const vd = verdict10(parts, r);
  let h = '<div class="d10i"><div class="d10sc"></div>' +
    '<div class="d10h"><div class="d10o"></div><div><b>AI CORE 判断</b><small>' + esc((m.zh ? m.zh + " " : "") + m.sym) + (ok && num(p) ? " · " + f(p, d) : "") + '</small></div><span class="d10bd ' + badge[1] + '">' + badge[0] + '</span></div>' +
    '<div class="d10g">' + gauge10(tot) + '</div>' +
    '<div class="d10t"><b class="' + (tot == null ? "uk" : inBand ? "fl" : tone10(tot)) + '">' + (tot == null ? "UNKNOWN" : (tot > 0 ? "+" : "") + tot) + '</b><small>' +
      (tot == null ? "没有足够数据算综合分" : (inBand ? "金色带内，不出信号" : tot > 0 ? "综合偏多 · 不是信号" : "综合偏空 · 不是信号") + (S.n < 3 ? " · 只算有分数的 " + S.n + " 项" : "")) + '</small></div>' +
    (vd ? '<p class="d10v">' + esc(vd) + '</p>' : '') +
    '<div class="d10r">' + ring(S.tech, "技术面") + ring(S.fund, "基本面", fb) + ring(S.cross, "跨市场") + '</div>' +
    '<div class="d10f"><b class="' + (fb ? fb[1] : "uk") + '">基本面 ' + (fb ? fb[0] : "UNKNOWN") + '</b><span>' + esc(fundTx || (A ? "" : "正在读基本面…")) + '</span></div>';
  if (!ok) h += '<p class="d10ns">' + esc(m.sym) + ' 现在' + esc(dqName8(m.dq)) + '，不给价位和情景。</p>';
  else if (r1 && s1) h += '<div class="d10s">' +
      '<div class="d10x L"><b>突破看多</b><p>H1 收在 ' + f(r1.v, d) + ' 上</p><div><span>SL ' + f(s1.v, d) + '</span><span>' + (r2 ? "TP " + f(r2.v, d) : "TP —") + '</span></div></div>' +
      '<div class="d10x S"><b>跌破看空</b><p>H1 收在 ' + f(s1.v, d) + ' 下</p><div><span>SL ' + f(r1.v, d) + '</span><span>' + (s2 ? "TP " + f(s2.v, d) : "TP —") + '</span></div></div></div>' +
      '<p class="d10ns">条件参考，不是信号。价位来自 MT5 关键位。</p>';
  h += '<div class="d10k" role="group" aria-label="低中高风险做法">' + [["l", "低风险"], ["m", "中风险"], ["h", "高风险"]].map(x => '<button data-rd10="' + esc(m.sym) + '|' + x[0] + '"' + (x[0] === "m" ? ' class="on"' : '') + '>' + x[1] + '</button>').join("") + '</div>';
  /* 看它怎么想 · 4 步 */
  const T = tfs10(A, m), tk = ["M5", "M15", "H1", "H4", "D1"].filter(k => T[k]);
  const nU = tk.filter(k => T[k] === "多").length, nD = tk.filter(k => T[k] === "空").length, big = [T.H4, T.D1].filter(Boolean);
  const bigDir = big.length && big.every(x => x === "多") ? ["大方向偏多", "up"] : big.length && big.every(x => x === "空") ? ["大方向偏空", "dn"] : ["方向不一致", "fl"];
  const rg = regime(m);
  let s = step10(1, "多周期趋势", tk.length ? bigDir[0] : "UNKNOWN", tk.length ? bigDir[1] : "fl",
    '<p>' + esc(A && A.dir_why ? String(A.dir_why).replace(/（.*$/, "") : (rg ? rg[0] + "，" + rg[1] : "")) + '</p>' +
    (tk.length ? '<div class="d10tf">' + tk.map(k => '<span><i class="' + (T[k] === "多" ? "u" : T[k] === "空" ? "d" : "") + '"></i>' + k + '</span>').join("") + '</div>' +
      kv10("周期对齐", (nU === tk.length || nD === tk.length ? "对齐" : "没对齐") + " · " + nD + " 空 " + nU + " 多 " + (tk.length - nU - nD) + " 平", nD > nU ? "dn" : nU > nD ? "up" : "") : kv10("周期", "UNKNOWN", "uk")));
  const pos = ok && num(p) && r1 && s1 ? (p - s1.v < r1.v - p ? "离下方支撑比较近" : "离上方阻力比较近") : "";
  s += step10(2, "关键位", ok ? (pos ? "在区间里" : "UNKNOWN") : dqName8(m.dq), "fl",
    ok ? (num(p) ? '<p>现价 ' + f(p, d) + (pos ? "，" + pos : "") + '。</p>' : '') + L.res.slice(0, 2).reverse().map(x => kv10("上方阻力" + (x.why ? " · " + esc(x.why) : ""), f(x.v, d), "dn")).join("") + L.sup.slice(0, 2).map(x => kv10("下方支撑" + (x.why ? " · " + esc(x.why) : ""), f(x.v, d), "up")).join("") + (!L.res.length && !L.sup.length ? kv10("关键位", "UNKNOWN", "uk") : "")
      : '<p>数据不可靠，不给价位。</p>');
  const cb = F && Array.isArray(F.cb) ? F.cb[0] : null, rel = F && Array.isArray(F.rel) ? F.rel : [], rk = k => rel.find(x => new RegExp(k, "i").test(String(x.k || "") + " " + String(x.name || "")));
  const dxy = rk("DXY|美元"), y10 = rk("US10Y|美债 10"), ry = rk("REAL|TIPS|实际利率"), rdir = x => { const v = String(x && x.dir || ""); return /up|涨|升/.test(v) ? ["上升", "up"] : /down|跌|降/.test(v) ? ["下降", "dn"] : ["持平", "fl"]; };
  const cell = (t, x, val) => '<div><small>' + t + '</small>' + (x ? '<b>' + esc(val) + '</b><em class="' + rdir(x)[1] + '">' + rdir(x)[0] + '</em>' : '<b class="uk">UNKNOWN</b>') + '</div>';
  const ev = F ? (F.cal || []).slice(0, 3) : [];
  s += step10(3, "基本面", fb ? fb[0] : "UNKNOWN", fb ? fb[1] : "fl",
    (F && F.sum && F.sum.why ? '<p>' + esc(F.sum.why) + '</p>' : '') +
    '<div class="d10fm"><div><small>' + esc(cb ? (cb.bank || CB9[cb.c] || cb.c) + " 利率" : "央行利率") + '</small>' + (cb && num(cb.rate) ? '<b>' + cb.rate.toFixed(2) + '%</b>' + (cb.stance ? '<em class="fl">' + esc(cb.stance) + '</em>' : '') : '<b class="uk">UNKNOWN</b>') + '</div>' +
      cell("美元指数 DXY", dxy, dxy && dxy.chg != null ? String(dxy.chg) : "") + cell("美债 10Y", y10, y10 && y10.chg != null ? String(y10.chg) : "") + cell("美债实际利率", ry, ry && ry.chg != null ? String(ry.chg) : "") + '</div>' +
    '<div class="d10sub">接下来的重要数据</div>' + (ev.length ? ev.map(e => '<div class="d10ev' + (/high/.test(e.imp || "") ? " hi" : "") + '"><span>' + esc((e.c ? e.c + " " : "") + calZh8(e.title || "")) + ' · ' + esc(when(e.ts)) + '</span><em>' + esc(left9(e.ts)) + '</em></div>').join("") : '<div class="d10ev"><span>' + (F ? "日历里暂时没有" : "UNKNOWN") + '</span></div>'));
  const eng = m.eng, nck = ncheck(m), best = eng && num(eng.buy) && num(eng.sell) ? Math.max(eng.buy, eng.sell) : null, need = eng && num(eng.need) ? eng.need : 6;
  s += step10(4, inBand ? "为什么 WAIT" : "为什么" + badge[0], inBand ? "没有验证信号" : "只是倾向，不是信号", "w",
    (best != null ? '<div class="d10br">' + Array.from({length: nck}, (_, i) => '<i class="' + (i < best ? "y" : "") + '"></i>').join("") + '</div><div class="d10bc"><span>ENGINE 条件 ' + best + ' / ' + nck + '（' + (eng.buy >= eng.sell ? "多" : "空") + '）</span><span>需要 ' + need + ' / ' + nck + '</span></div>' : kv10("ENGINE 条件", "UNKNOWN", "uk")) +
    (ok && r1 ? kv10("H1 收在 " + f(r1.v, d) + " 上", "改看突破做多", "up") : "") + (ok && s1 ? kv10("H1 收在 " + f(s1.v, d) + " 下", "改看跌破做空", "dn") : "") +
    (A && A.invalid ? kv10("失效条件", esc(A.invalid)) : ""), true);
  h += '<details class="d10w"><summary><span>看它怎么想 · 4 步</span><em>▾</em></summary><div class="d10p">' + s + '</div></details>';
  if (parts.length) h += '<details class="d10w"><summary><span>AI CORE 的完整回答</span><em>▾</em></summary><div class="d10q d10tx" style="margin-top:12px">' + txt10(parts) + '</div></details>';
  h += '<div class="d10ft">分数：技术面来自 ' + (S.techSrc === "agent" ? "技术 agent" : "ENGINE 检查") + '，没有分数的格子不算进综合分，没有数据的显示 UNKNOWN。市场分析，不是交易建议。</div></div>';
  return h;
}
function aiAnswer(r, q) {
  const m = r && r.ok ? (findSym(q || "") || findSym(r.text || "")) : null;
  if (!r || !r.ok || !m || ana8Off8()) return aiAnswerOld(r || {}, q);
  css10();
  const id = "d10-" + (++D10N), el = add(card10(r, q, m, id), "dec d10"); el.id = id;
  if (!(m.ana && m.ana.sym)) { let n = 0; const re = () => { const c = AN8[m.sym]; if (c && c.r && !c.busy) { const x = document.getElementById(id); if (x) { const op = [...x.querySelectorAll("details")].map(z => z.open); x.innerHTML = card10(r, q, mk(m.sym) || m, id); x.querySelectorAll("details").forEach((z, i) => { z.open = !!op[i]; }); } return; } if (++n < 70) setTimeout(re, 500); }; setTimeout(re, 500); }
  add('<div class="oq">想看哪一部分？</div>', "oq");
  add(opts9(m), "opts");
}
document.addEventListener("click", async e => {
  const b = e.target.closest && e.target.closest("[data-rd10]"); if (!b) return;
  const [sym, k] = b.dataset.rd10.split("|"); b.parentNode.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
  await card9("plan", sym);
  const ks = document.querySelectorAll(".c9k"), last = ks[ks.length - 1]; if (last) pick9(last.id + "|" + k);
});
/* ---------- end dash10 ---------- */
