#!/usr/bin/env node
/**
 * Static footer checks for the 14 Up2Reset HTML pages.
 * Node built-ins only. Playwright is resolved at runtime via NODE_PATH
 * or PLAYWRIGHT_MODULE and is not a project dependency.
 *
 *   NODE_PATH=/path/to/node_modules node scripts/verify-footer-links.mjs \
 *     --evidence /path/to/up2reset-evidence
 */

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_EVIDENCE = path.resolve(
  ROOT,
  "..",
);

const STRETCHLY = "/stretchly-cannot-be-opened/";
const TIMEOUT = "/time-out-requires-macos-26/";
const ZH_STRETCHLY = "/zh/stretchly-cannot-be-opened/";
const ZH_TIMEOUT = "/zh/time-out-requires-macos-26/";
const ANCHOR = {
  [STRETCHLY]: "Stretchly Gatekeeper",
  [TIMEOUT]: "Time Out / macOS 26",
  [ZH_STRETCHLY]: "Stretchly Gatekeeper",
  [ZH_TIMEOUT]: "Time Out / macOS 26",
};
const BADGE =
  '<a href="https://nativeshelf.com?ref=badge" target="_blank" title="Featured on NativeShelf.com"><img src="https://nativeshelf.com/badge/dark.png?v=6" alt="Featured on NativeShelf.com" width="232" height="68" /></a>';

const PAGES = [
  { path: "/", file: "index.html", lang: "en" },
  { path: "/guide/", file: "guide/index.html", lang: "en" },
  { path: "/faq/", file: "faq/index.html", lang: "en" },
  { path: "/support/", file: "support/index.html", lang: "en" },
  { path: "/privacy/", file: "privacy/index.html", lang: "en" },
  { path: STRETCHLY, file: "stretchly-cannot-be-opened/index.html", lang: "en", article: true },
  { path: TIMEOUT, file: "time-out-requires-macos-26/index.html", lang: "en", article: true },
  { path: "/zh/", file: "zh/index.html", lang: "zh" },
  { path: "/zh/guide/", file: "zh/guide/index.html", lang: "zh" },
  { path: "/zh/faq/", file: "zh/faq/index.html", lang: "zh" },
  { path: "/zh/support/", file: "zh/support/index.html", lang: "zh" },
  { path: "/zh/privacy/", file: "zh/privacy/index.html", lang: "zh" },
  { path: ZH_STRETCHLY, file: "zh/stretchly-cannot-be-opened/index.html", lang: "zh", article: true },
  { path: ZH_TIMEOUT, file: "zh/time-out-requires-macos-26/index.html", lang: "zh", article: true },
];

const EXPECTED_HTML = [
  "404.html",
  ...PAGES.map((page) => page.file),
].sort();

const SHOTS = [
  { path: "/", label: "英文首页 /" },
  { path: "/zh/", label: "中文首页 /zh/" },
  { path: STRETCHLY, label: "英文子页 /stretchly-cannot-be-opened/" },
  { path: ZH_TIMEOUT, label: "中文子页 /zh/time-out-requires-macos-26/" },
];

const WIDTHS = [375, 1280];

function argValue(flag) {
  const index = process.argv.indexOf(flag);
  return index === -1 ? "" : process.argv[index + 1] || "";
}

function walkHtml(dir, rel = "") {
  const found = [];
  for (const name of fs.readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const abs = path.join(dir, name);
    const next = rel ? `${rel}/${name}` : name;
    if (fs.statSync(abs).isDirectory()) found.push(...walkHtml(abs, next));
    else if (name.endsWith(".html")) found.push(next);
  }
  return found;
}

function contentType(file) {
  const ext = path.extname(file);
  return {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".png": "image/png",
    ".xml": "application/xml; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
  }[ext] || "application/octet-stream";
}

function startServer(root) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith("/")) rel += "index.html";
    const file = path.normalize(path.join(root, rel));
    if (file !== root && !file.startsWith(root + path.sep)) {
      res.writeHead(403);
      res.end("forbidden");
      return;
    }
    fs.readFile(file, (error, data) => {
      if (error) {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
        res.end("not found");
        return;
      }
      res.writeHead(200, { "content-type": contentType(file) });
      res.end(data);
    });
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve({ server, origin: `http://127.0.0.1:${address.port}` });
    });
  });
}

function request(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => {
        resolve({
          status: res.statusCode || 0,
          body: Buffer.concat(chunks).toString("utf8"),
        });
      });
    }).on("error", reject);
  });
}

function footerNav(html) {
  const footer = html.match(/<footer class="foot">([\s\S]*?)<\/footer>/);
  if (!footer) return { error: "缺少 footer.foot", links: [], footer: "" };
  const nav = footer[1].match(/<nav>([\s\S]*?)<\/nav>/);
  if (!nav) return { error: "页脚缺少 nav", links: [], footer: footer[1] };
  const links = [];
  const re = /<a href="([^"]+)">([^<]*)<\/a>/g;
  let match;
  while ((match = re.exec(nav[1]))) {
    links.push({ href: match[1], text: match[2].trim() });
  }
  return { error: "", links, footer: footer[1] };
}

function expectLink(links, href, text) {
  const found = links.find((link) => link.href === href);
  if (!found) return `缺少 ${href}`;
  if (found.text !== text) return `${href} 锚文本是「${found.text}」，期望「${text}」`;
  return "";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function loadChromium() {
  const spec = process.env.PLAYWRIGHT_MODULE || "playwright";
  const loaded = await import(spec);
  if (!loaded.chromium) throw new Error(`${spec} 没有 chromium`);
  return loaded.chromium;
}

function renderPanel({ command, exitCode, rows, shots, notes }) {
  const shotHtml = shots.map((shot) => `
    <figure>
      <figcaption>${escapeHtml(shot.label)} · ${shot.width}px</figcaption>
      <img alt="${escapeHtml(shot.label)} ${shot.width}px 页脚" src="data:image/png;base64,${shot.base64}">
    </figure>`).join("");
  const rowHtml = rows.map((row) => `
    <tr>
      <td><code>${escapeHtml(row.path)}</code></td>
      <td>${row.status}</td>
      <td>${escapeHtml(row.links)}</td>
      <td>${escapeHtml(row.targets)}</td>
      <td>${row.badge}</td>
      <td>${escapeHtml(row.overflow)}</td>
      <td>${escapeHtml(row.problems || "通过")}</td>
    </tr>`).join("");
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Up2Reset 页脚验收 · 2026-12-30</title>
  <style>
    :root { color-scheme: light; --ink: #102222; --muted: #3d5c5c; --line: #d9d3c6; --cream: #f4f0e6; --card: #fffdf8; }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--cream); color: var(--ink); font: 16px/1.5 "Iowan Old Style", Palatino, "Palatino Linotype", serif; }
    main { width: min(1180px, calc(100% - 2rem)); margin: 1.5rem auto 3rem; }
    h1 { font-size: 2rem; line-height: 1.15; margin: 0 0 0.4rem; }
    h2 { font-size: 1.25rem; margin: 2rem 0 0.6rem; }
    p, li { color: var(--muted); }
    code, td, th { font-family: ui-monospace, "SF Mono", Menlo, monospace; font-size: 0.82rem; }
    .status { display: inline-block; padding: 0.15rem 0.55rem; border-radius: 999px; background: ${exitCode === 0 ? "#1f7a4d" : "#9d2c2c"}; color: white; font-family: ui-monospace, Menlo, monospace; font-size: 0.85rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; }
    figure { margin: 0; background: var(--card); border: 1px solid var(--line); padding: 0.6rem; }
    figcaption { margin-bottom: 0.45rem; color: var(--muted); font-size: 0.92rem; }
    img { width: 100%; height: auto; background: white; border: 1px solid var(--line); }
    table { width: 100%; border-collapse: collapse; background: var(--card); }
    th, td { border: 1px solid var(--line); padding: 0.45rem 0.5rem; vertical-align: top; text-align: left; }
    th { background: #efe9db; }
    .notes { padding-left: 1.2rem; }
  </style>
</head>
<body>
  <main>
    <p class="status">exit ${exitCode}</p>
    <h1>Up2Reset 页脚链接验收</h1>
    <p>2026-12-30。只检查既有 14 个中英文页面的页脚入口、徽章、HTTP 200 和 375 / 1280 横向溢出。没有新建文章页。</p>
    <h2>命令与退出码</h2>
    <p><code>${escapeHtml(command)}</code></p>
    <p>退出码：<strong>${exitCode}</strong></p>
    <h2>页脚截图</h2>
    <div class="grid">${shotHtml}</div>
    <h2>14 个页面</h2>
    <table>
      <thead>
        <tr>
          <th>页面</th>
          <th>HTTP</th>
          <th>页脚 nav</th>
          <th>内部链接</th>
          <th>徽章</th>
          <th>溢出 scrollWidth/innerWidth</th>
          <th>结果</th>
        </tr>
      </thead>
      <tbody>${rowHtml}</tbody>
    </table>
    <h2>核对说明</h2>
    <ul class="notes">
      ${notes.map((note) => `<li>${escapeHtml(note)}</li>`).join("")}
    </ul>
  </main>
</body>
</html>
`;
}

async function main() {
  const evidence = path.resolve(argValue("--evidence") || DEFAULT_EVIDENCE);
  const failures = [];
  const notes = [];
  const rows = [];

  const htmlFiles = walkHtml(ROOT).sort();
  if (htmlFiles.join("\n") !== EXPECTED_HTML.join("\n")) {
    failures.push(`HTML 文件集合变化：${htmlFiles.join(", ")}`);
  } else {
    notes.push("仓库 HTML 仍是原来的 15 个文件（14 个内容页 + 404.html），没有新建文章页。");
  }

  const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
  for (const loc of [STRETCHLY, TIMEOUT, ZH_STRETCHLY, ZH_TIMEOUT]) {
    const absolute = `https://up2reset.com${loc}`;
    if (!sitemap.includes(`<loc>${absolute}</loc>`)) failures.push(`sitemap 缺少 ${absolute}`);
  }
  notes.push("sitemap.xml 已收录 4 个中英文 URL；本脚本只核对，不改写。");

  const { server, origin } = await startServer(ROOT);
  const overflow = new Map();
  const shots = [];
  let exitCode = 1;

  try {
    const missing = await request(`${origin}/this-page-should-404`);
    if (missing.status !== 404) failures.push(`缺失路径应返回 404，实际 ${missing.status}`);

    const notFound = await request(`${origin}/404.html`);
    if (notFound.status !== 200) failures.push(`/404.html 返回 ${notFound.status}`);
    else notes.push("/404.html 返回 200。它没有站内页脚，不要求竞品链接或徽章。");

    for (const page of PAGES) {
      const response = await request(origin + page.path);
      const problems = [];
      if (response.status !== 200) problems.push(`HTTP ${response.status}`);
      const parsed = footerNav(response.body);
      if (parsed.error) problems.push(parsed.error);

      const required = page.lang === "en"
        ? [STRETCHLY, TIMEOUT].filter((href) => href !== page.path)
        : [ZH_STRETCHLY, ZH_TIMEOUT].filter((href) => href !== page.path);
      if (page.article) required.push(page.lang === "en" ? "/guide/" : "/zh/guide/");

      for (const href of required) {
        const text = href === "/guide/" ? "Guide" : href === "/zh/guide/" ? "教程" : ANCHOR[href];
        const issue = expectLink(parsed.links, href, text);
        if (issue) problems.push(issue);
      }
      if (parsed.links.some((link) => link.href === page.path)) problems.push("页脚自链");
      if (!response.body.includes(BADGE)) problems.push("NativeShelf 徽章不完整");
      if (!response.body.includes("© 2026 Up2Reset")) problems.push("版权行被改动");

      const preserved = [];
      if (page.path === "/" || page.path === "/zh/") {
        preserved.push(
          "https://github.com/chenhuaizhe/up2reset",
          "https://www.bigbeefit.com/",
        );
      }
      if (page.path === "/faq/" || page.path === "/zh/faq/") {
        preserved.push("https://github.com/chenhuaizhe/up2reset");
      }
      if (page.path === STRETCHLY || page.path === ZH_STRETCHLY) {
        preserved.push("ct=seo-stretchly");
      }
      if (page.path === TIMEOUT || page.path === ZH_TIMEOUT) {
        preserved.push("ct=seo-timeout");
      }
      for (const token of preserved) {
        if (!parsed.footer.includes(token) && !response.body.includes(token)) {
          problems.push(`原有标记丢失：${token}`);
        }
      }
      for (const token of ["https://github.com/chenhuaizhe/up2reset", "https://www.bigbeefit.com/"]) {
        if ((page.path === "/" || page.path === "/zh/") && !parsed.footer.includes(token)) {
          problems.push(`页脚外链丢失：${token}`);
        }
      }
      if ((page.path === "/faq/" || page.path === "/zh/faq/") && !parsed.footer.includes("https://github.com/chenhuaizhe/up2reset")) {
        problems.push("页脚 GitHub 丢失");
      }

      const internal = [...new Set(parsed.links.map((link) => link.href).filter((href) => href.startsWith("/")))];
      const targetNotes = [];
      for (const href of internal) {
        const target = await request(origin + href);
        targetNotes.push(`${href} ${target.status}`);
        if (target.status !== 200) problems.push(`${href} → ${target.status}`);
      }

      if (problems.length) failures.push(`${page.path}: ${problems.join("；")}`);
      rows.push({
        path: page.path,
        status: String(response.status),
        links: parsed.links.map((link) => `${link.text} → ${link.href}`).join(" | "),
        targets: targetNotes.join(" | "),
        badge: response.body.includes(BADGE) ? "保留" : "缺失",
        overflow: "",
        problems: problems.join("；"),
      });
    }

    const chromium = await loadChromium();
    const browser = await chromium.launch({
      channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
      headless: true,
      args: ["--hide-scrollbars"],
    });
    try {
      for (const width of WIDTHS) {
        const context = await browser.newContext({
          viewport: { width, height: width === 375 ? 812 : 900 },
          deviceScaleFactor: 1,
        });
        const page = await context.newPage();
        for (const item of PAGES) {
          await page.goto(origin + item.path, { waitUntil: "domcontentloaded", timeout: 15000 });
          await page.locator("footer.foot").scrollIntoViewIfNeeded();
          const metrics = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
          }));
          const key = `${item.path}@${width}`;
          overflow.set(key, metrics);
          if (metrics.scrollWidth > metrics.innerWidth) {
            failures.push(`${item.path} 在 ${width}px 横向溢出 ${metrics.scrollWidth}>${metrics.innerWidth}`);
          }
          if (SHOTS.some((shot) => shot.path === item.path)) {
            const png = await page.locator("footer.foot").screenshot();
            shots.push({
              path: item.path,
              label: SHOTS.find((shot) => shot.path === item.path).label,
              width,
              base64: Buffer.from(png).toString("base64"),
            });
          }
        }
        await context.close();
      }
    } finally {
      await browser.close();
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  for (const row of rows) {
    const parts = WIDTHS.map((width) => {
      const metrics = overflow.get(`${row.path}@${width}`);
      return metrics ? `${width}:${metrics.scrollWidth}/${metrics.innerWidth}` : `${width}:未测`;
    });
    row.overflow = parts.join(" · ");
  }

  notes.push("Playwright 使用本机 Google Chrome（channel=chrome），视口 375×812 与 1280×900，断言 documentElement.scrollWidth <= innerWidth。");
  notes.push("截图是页脚区域：英文首页、中文首页，以及英文 Stretchly 子页、中文 Time Out 子页。");
  if (failures.length) {
    notes.push(`失败 ${failures.length} 项：${failures.join(" / ")}`);
  } else {
    notes.push("HTTP、页脚链接、徽章和两个视口的横向溢出全部通过。");
  }

  exitCode = failures.length ? 1 : 0;
  fs.mkdirSync(evidence, { recursive: true });
  const panelPath = path.join(evidence, "verify-panel.html");
  const command = `NODE_PATH=${process.env.NODE_PATH || ""} node scripts/verify-footer-links.mjs --evidence ${evidence}`;
  fs.writeFileSync(panelPath, renderPanel({ command, exitCode, rows, shots, notes }));
  console.log(JSON.stringify({
    exitCode,
    panel: panelPath,
    pages: rows.length,
    shots: shots.length,
    failures,
  }, null, 2));
  process.exit(exitCode);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
