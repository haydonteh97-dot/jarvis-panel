# Put v8 on staging (/v8-preview/) — for the VPS Claude Code session

1. Copy the folder `v8-preview/` (index.html + galaxy6.jpg) into the jarvis-panel repo root as `v8-preview/`. Do not touch `/`, `v5/`, `v6-preview/` or the backups.
2. Commit and push. GitHub Pages URL: https://haydonteh97-dot.github.io/jarvis-panel/v8-preview/
3. To open it with live data inside Telegram, the owner needs a web_app button pointing at
   `https://haydonteh97-dot.github.io/jarvis-panel/v8-preview/?api=<same tunnel URL the /app button uses>`
   (same pattern as the current /v5 button; owner-only, members stay on /v5).
   A plain link without `?api=` only shows "这里没有数据".
4. 截图分析 stays on "暂时停用" until `/api/shot` exists (see API_SPEC.md). Everything else works with today's snapshot.
5. Rollback = delete the `v8-preview/` folder. Promoting to /v5 later is a separate step after boss checks staging.
