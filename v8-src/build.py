import sys
src, out = sys.argv[1], sys.argv[2]
LIVE = "--live" in sys.argv
s = open(src, encoding="utf-8").read()
css = open("v8.css", encoding="utf-8").read()
js = open("v8.js", encoding="utf-8").read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (old[:80], n)
    s = s.replace(old, new)
rep("function homeTab() {", "function homeTabOld() {")
rep("function anaTab() {", "function anaTabOld() {")
rep("function aiTab() {", "function aiTabOld() {")
rep("function sigTab() {", "function sigTabOld() {")
rep("function aiAnswer(r, q) {", "function aiAnswerOld(r, q) {")   # dash10 (2026-12-24): owner gauge card in v8.js, members keep the old answer
rep("function sigBox(s) {", "function sigBoxOld(s) {")
rep("function ideaCard6(s) {", "function ideaCard6Old(s) {")
rep("function tpPart6(m, p) {", "function tpPart6Old(m, p) {")
rep("</head>", "<style>\n" + css + "</style>\n</head>")
# + button before the mic
rep('<button type="button" class="mic" id="mic"', '<button type="button" class="mic pls8" id="pls8" aria-label="加到对话里"><svg class="ic" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>\n <button type="button" class="mic" id="mic"')
# add sheet + hidden file input, after the signal-detail sheet
sheet = ('<div class="acct" id="add8"><div class="sheet" role="dialog" aria-label="加到对话里"><div class="grab"></div><div>'
 '<div class="ad8h"><b>加到对话里</b></div>'
 '<div class="ad8g">截图分析</div>'
 '<button class="ad8r on" data-act8="pick"><span class="si"><svg class="ic" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg></span><div><b>从相册选图表截图</b><small>AI CORE 看图，说趋势、支撑阻力和可能的进场区</small></div></button>'
 '<div class="ad8g">其他</div>'
 '<button class="ad8r" data-act8="cal"><span class="si"><svg class="ic" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg></span><div><b>这周的数据和日历</b><small>看经济日历</small></div></button>'
 '<p class="ad8n">发图后可以选低、中、高风险三种做法。</p>'
 '</div><button class="close" data-close="add8">关闭</button></div></div>\n'
 '<input type="file" id="fi8" accept="image/*" hidden>\n')
rep('<div class="bzv" id="bzv"', sheet + '<div class="bzv" id="bzv"')
# v8 script runs before the main script
rep('<div class="toast" id="toast"></div>\n<script>', '<div class="toast" id="toast"></div>\n<script>\n' + ("var LIVE8_FLAG = true;\n" if LIVE else "") + js + '\n</script>\n<script>')
# demo data when nothing real came with the page
if not LIVE:
    rep('if (!D || !D.v) return noData(BOOTERR || "这里没有数据。在 Telegram 里给 JARVIS 发 /app，再从那条消息打开。");',
        'if (!D || !D.v) { D = demoD8(); DEMO8 = true; }')
# demo note on top of every tab
rep('function banners() {\n  let h = "";', 'function banners() {\n  let h = demoStrip8();')
# 行情 row tag
rep("'<span class=\"nm6\"><b>' + esc(m.sym) + '</b><small>' + esc(m.zh || \"\") + '</small></span>'",
    "'<span class=\"nm6\"><b>' + esc(m.sym) + '</b><small>' + esc(m.zh || \"\") + mtag8(m) + '</small></span>'")
# weekend card + 本周回顾 at the top of the calendar
rep("  if (!ev.length) return h + '<div class=\"empty\">日历现在是空的。", "  h += wk8();\n  if (!ev.length) return h + '<div class=\"empty\">日历现在是空的。")
rep('<button data-t="home" class="on"><svg class="ic" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="8" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="15" width="7" height="6" rx="1.5"/></svg>桌面</button>',
    '<button data-t="ai" class="on j"><svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/></svg>桌面</button>')
rep('<button data-t="ai" class="j"><svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/></svg>JARVIS</button>',
    '<button data-t="home"><svg class="ic" viewBox="0 0 24 24"><path d="M3 17l5-5 4 4 8-9"/><path d="M3 21h18"/></svg>行情</button>')
rep("<title>JARVIS AI CORE</title>", "<title>" + ("JARVIS AI CORE" if LIVE else "AI CORE 预览 v8") + "</title>" + ("" if LIVE else "\n<meta name=\"claude:search\" content=\"A dark mobile trading panel preview with sample data. It shows a market list with small level tags, a weekend economic calendar with a countdown to the Monday open and a weekly review, and a chart screenshot analysis flow with low, medium and high risk plans drawn on the image. Like a Telegram mini app dashboard.\">"))
rep('document.body.classList.toggle("ai", t === "ai"); $("#inp").classList.toggle("on", t === "ai");',
    'document.body.classList.toggle("ai", t === "ai"); document.body.classList.toggle("ana8", t === "ana"); $("#inp").classList.toggle("on", t === "ai");')
rep('header(); wire(); go("home");', 'header(); wire(); go("ai");')
# VPS patch cards9 (2026-12-22): the four 想看哪一部分 cards (functions in v8.js: opts9, card9, pick9)
rep('[\'chart|chart|看图表\', \'lv|layers|看关键位\', \'news|news|看新闻\', \'risk|alert|看风险\'].map(x => { const [k, i, t] = x.split("|"); return \'<button data-opt="\' + k + \'|\' + esc(m.sym) + \'">\' + ic(i) + t + \'</button>\'; }).join("")', 'opts9(m)', 2)
rep('  if (d.opt) { const [k, s] = d.opt.split("|"); return opt(k, s); }', '  if (d.c9) { const [k, s] = d.c9.split("|"); return card9(k, s); }   /* VPS patch cards9 */\n  if (d.rk9) return pick9(d.rk9);\n  if (d.opt) { const [k, s] = d.opt.split("|"); return opt(k, s); }')

for k in ['if (d.tf) { CTF = d.tf; CHX = null; return anaTab(); }', 'if (d.tg) { if (d.tg === "ema") CEMA = !CEMA; else CLV = !CLV; return anaTab(); }', 'if (d.fx != null) { FX = FX === +d.fx ? null : +d.fx; return anaTab(); }', 'if (d.hm) { HMS = HMS === d.hm ? null : d.hm; return anaTab(); }']:
    rep(k, k.replace("anaTab()", "anaTabOld()"))
rep('window.addEventListener("resize", () => { if (TAB === "ana") draw(); });', 'window.addEventListener("resize", () => { if (TAB === "home" && DET8) draw(); });')
rep('if (!m) { $("#t-ana").innerHTML = banners() + ', 'if (!m) { $("#t-home").innerHTML = back8() + banners() + ')
rep("  let h = banners() + '<div class=\"card hero\"><div class=\"meta\">' + sicon6(m.sym, 24) + '<b style=\"color:var(--ink);font-size:15px\">' + esc(m.sym) + '</b><span>' + esc(m.zh || \"\") + '</span><span style=\"margin-left:auto\">' + (rg", "  let h = back8() + banners() + '<div class=\"card hero\"><div class=\"meta\">' + sicon6(m.sym, 24) + '<b style=\"color:var(--ink);font-size:15px\">' + esc(m.sym) + '</b><span>' + esc(m.zh || \"\") + '</span><span style=\"margin-left:auto\">' + (rg")
rep("  let h = back8() + banners() + '<div class=\"card hero\">", "  let h = back8() + banners() + ana8Card(m) + '<div class=\"card hero\">")
rep("'<span class=\"pv6\"><b data-px=\"' + esc(m.sym) + '\">' + f(p, m.d) + '</b><small class=\"' + c + '\">' + (num(m.chg) ? sg(m.chg, 2) + \"%\" : \"\") + '</small></span></button>'", "(dqOk8(m) ? '<span class=\"pv6\"><b data-px=\"' + esc(m.sym) + '\">' + f(p, m.d) + '</b><small class=\"' + c + '\">' + (num(m.chg) ? sg(m.chg, 2) + \"%\" : \"\") + '</small></span>' : '<span class=\"pv6\"><b>—</b><small>' + esc(dqName8(m.dq)) + '</small></span>') + '</button>'")
rep('  $("#t-ana").innerHTML = h; requestAnimationFrame(draw);', '  $("#t-home").innerHTML = h; requestAnimationFrame(draw);')
rep('<button data-t="ana"><svg class="ic" viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>分析</button>',
    '<button data-t="ana"><svg class="ic" viewBox="0 0 24 24"><path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M4 12h16"/></svg>截图分析</button>')
rep('e.imp = String(e.imp || "").toLowerCase(); });', 'e.imp = String(e.imp || "").toLowerCase(); e.title = calZh8(e.title); });')
import re
s = re.sub(r'(?<![A-Za-z_/*])JARVIS(?![A-Za-z_])', 'AI CORE', s).replace("AI CORE AI CORE", "AI CORE")
open(out, "w", encoding="utf-8").write(s)
print("ok", len(s))
