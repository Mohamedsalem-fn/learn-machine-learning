/**
 * -------------------------------------------------------------------------------
 * Author: Mohamed Salem (Expert AI Engineer & Automation Architect)
 * Focus: AI Engineering | Automation | LLMs | Agentic Systems | MLOps
 * Copyright (c) 2026. All Rights Reserved.
 * -------------------------------------------------------------------------------
 */

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const ARTIFACT_DIR = '/home/elqary/.gemini/antigravity/brain/9e2b2155-38e6-44f3-8c53-626ebcf81a92';
const CHROME_PATH = '/home/elqary/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2'
};

function startStaticServer(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      let filePath = path.join(dir, urlPath === '/' ? 'index.html' : urlPath);
      if (!filePath.startsWith(dir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(dir, 'index.html');
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

function assert(cond, msg) {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

async function waitForAppReady(page) {
  await page.waitForFunction(() => {
    const app = document.querySelector('#app.artboard');
    const loading = document.documentElement.classList.contains('is-loading');
    return app && !app.hasAttribute('inert') && !loading;
  }, { timeout: 20000 });
  await page.waitForTimeout(350);
}

async function main() {
  assert(fs.existsSync(DIST_DIR), 'dist/ directory must exist (run npm run build first)');
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

  const { server, url } = await startStaticServer(DIST_DIR);
  const browser = await chromium.launch({
    executablePath: fs.existsSync(CHROME_PATH) ? CHROME_PATH : undefined,
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
  });

  const report = {
    url,
    viewports: {},
    interactions: {},
    screenshots: [],
    errors: { console: [], pageerror: [], httpSameOrigin: [], httpExternal: [] }
  };

  try {
    // 1. Viewport matrix checks
    const viewports = [
      { name: 'desktop', width: 1440, height: 900 },
      { name: 'mobile', width: 390, height: 844 },
      { name: 'small-mobile', width: 320, height: 740 },
      { name: 'landscape-mobile', width: 844, height: 390 }
    ];

    for (const vp of viewports) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          report.errors.console.push(`[${vp.name}] ${msg.text()}`);
        }
      });
      page.on('pageerror', (err) => {
        report.errors.pageerror.push(`[${vp.name}] ${err.message}`);
      });
      page.on('response', (res) => {
        if (res.status() >= 400) {
          const rUrl = res.url();
          if (rUrl.startsWith(url)) {
            report.errors.httpSameOrigin.push(`[${vp.name}] ${res.status()} ${rUrl}`);
          } else {
            report.errors.httpExternal.push(`[${vp.name}] ${res.status()} ${rUrl}`);
          }
        }
      });

      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await waitForAppReady(page);

      const metrics = await page.evaluate(() => {
        const cards = [...document.querySelectorAll('#lesson-list .lesson')];
        const thumbsOk = cards.filter((c) => {
          const img = c.querySelector('img.lesson-thumb');
          return img && img.complete && img.naturalWidth > 20;
        }).length;
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          overflowX: document.documentElement.scrollWidth > window.innerWidth,
          isCompact: document.documentElement.classList.contains('compact'),
          lessonCount: cards.length,
          thumbsOk,
          hasCanvas: Boolean(document.querySelector('#stage canvas'))
        };
      });

      assert(!metrics.overflowX, `${vp.name} horizontal overflow: ${metrics.scrollWidth} > ${metrics.innerWidth}`);
      assert(metrics.lessonCount === 16, `${vp.name} expected 16 lessons, got ${metrics.lessonCount}`);
      assert(metrics.thumbsOk === 16, `${vp.name} expected 16 valid thumbnails, got ${metrics.thumbsOk}`);
      assert(metrics.hasCanvas, `${vp.name} missing WebGL canvas in #stage`);

      report.viewports[vp.name] = metrics;

      if (vp.name === 'mobile') {
        const shotPath = path.join(ARTIFACT_DIR, 'mobile-390.png');
        await page.screenshot({ path: shotPath });
        report.screenshots.push(shotPath);
      }

      if (vp.name === 'desktop') {
        const heroShot = path.join(ARTIFACT_DIR, 'desktop-hero.png');
        await page.screenshot({ path: heroShot });
        report.screenshots.push(heroShot);

        // Info tabs check
        const tabTexts = {};
        for (const tab of ['overview', 'tensors', 'steps', 'specs']) {
          await page.click(`.tabs [role="tab"][data-tab="${tab}"]`);
          await page.waitForTimeout(160);
          tabTexts[tab] = await page.textContent('#info-content');
          assert(tabTexts[tab] && tabTexts[tab].trim().length > 10, `Tab ${tab} empty`);
        }
        assert(tabTexts.overview !== tabTexts.tensors, 'Tab content did not switch cleanly');
        report.interactions.tabsVerified = true;

        // Interactive param chip + inspector check
        await page.click('.code .param');
        await page.waitForTimeout(220);
        const inspState = await page.evaluate(() => {
          const insp = document.querySelector('#inspector');
          const paths = [...document.querySelectorAll('#insp-lines path')].map((p) => p.getAttribute('d') || '');
          const inputs = document.querySelectorAll('.insp-row input').length;
          return {
            isOn: insp?.classList.contains('is-on'),
            pathCount: paths.length,
            hasNaNPath: paths.some((d) => d.includes('NaN') || d.includes('undefined')),
            inputs
          };
        });
        assert(inspState.isOn, 'Inspector did not open on param chip click');
        assert(inspState.inputs > 0, 'Inspector has no parameter inputs');
        assert(!inspState.hasNaNPath, 'Inspector SVG leader path contains NaN');
        report.interactions.inspector = inspState;

        // Lesson runs & live screenshots
        const runLessons = [
          { id: 'gradient-descent', file: 'desktop-gradient-descent.png' },
          { id: 'svm', file: 'desktop-svm-kernel.png' },
          { id: 'neural-network', file: 'desktop-neural-net.png' },
          { id: 'attention', file: 'desktop-transformer-attention.png' }
        ];

        report.interactions.lessons = {};
        for (const item of runLessons) {
          await page.click(`#lesson-list .lesson[data-id="${item.id}"]`);
          await page.waitForTimeout(260);
          await page.click('#btn-run');
          await page.waitForTimeout(950);

          const runCheck = await page.evaluate(() => {
            const card = document.querySelector('.code-card');
            const consoleText = document.querySelector('#console-lines')?.textContent || '';
            const statusText = document.querySelector('#console-status')?.textContent || '';
            const svgHtml = document.querySelector('#diagram-view')?.innerHTML || '';
            const metricText = document.querySelector('#diagram-metric')?.textContent || '';
            return {
              state: card?.dataset.state,
              consoleLen: consoleText.trim().length,
              statusText: statusText.trim(),
              metricText: metricText.trim(),
              hasBadConsole: /\bNaN\b|\bundefined\b/.test(consoleText),
              hasSvg: svgHtml.includes('<svg'),
              hasBadSvg: svgHtml.includes('NaN') || svgHtml.includes('undefined')
            };
          });

          assert(runCheck.state === 'running', `Lesson ${item.id} code-card not running (got ${runCheck.state})`);
          assert(runCheck.consoleLen > 10, `Lesson ${item.id} console empty`);
          assert(!runCheck.hasBadConsole, `Lesson ${item.id} console contains NaN/undefined`);
          assert(runCheck.hasSvg && !runCheck.hasBadSvg, `Lesson ${item.id} diagram SVG invalid or NaN`);

          const shotPath = path.join(ARTIFACT_DIR, item.file);
          await page.screenshot({ path: shotPath });
          report.screenshots.push(shotPath);
          report.interactions.lessons[item.id] = runCheck;
        }

        // Dark studio theme
        await page.click('#quick-theme-btn');
        await page.waitForTimeout(280);
        const darkTheme = await page.evaluate(() => document.documentElement.dataset.theme);
        assert(darkTheme === 'dark', `Expected dark theme, got ${darkTheme}`);
        const darkShot = path.join(ARTIFACT_DIR, 'desktop-dark-mode.png');
        await page.screenshot({ path: darkShot });
        report.screenshots.push(darkShot);

        // Switch back to editorial light before Arabic RTL screenshot (or test RTL clearly)
        await page.click('#quick-theme-btn');
        await page.waitForTimeout(200);

        // Arabic RTL mode
        await page.click('#quick-lang-btn');
        await page.waitForTimeout(320);
        const rtlCheck = await page.evaluate(() => ({
          lang: document.documentElement.lang,
          dir: document.documentElement.dir,
          isRtl: document.documentElement.classList.contains('is-rtl'),
          overflowX: document.documentElement.scrollWidth > window.innerWidth,
          titleText: document.querySelector('.brand-title')?.textContent?.trim() || ''
        }));
        assert(rtlCheck.lang === 'ar' && rtlCheck.isRtl, 'Arabic RTL mode did not activate');
        assert(!rtlCheck.overflowX, 'Arabic RTL caused horizontal overflow');
        const rtlShot = path.join(ARTIFACT_DIR, 'desktop-arabic-rtl.png');
        await page.screenshot({ path: rtlShot });
        report.screenshots.push(rtlShot);
        report.interactions.rtl = rtlCheck;
      }

      await context.close();
    }

    assert(report.errors.console.length === 0, `Console errors: ${report.errors.console.join(' | ')}`);
    assert(report.errors.pageerror.length === 0, `Page errors: ${report.errors.pageerror.join(' | ')}`);
    assert(report.errors.httpSameOrigin.length === 0, `Same-origin HTTP errors: ${report.errors.httpSameOrigin.join(' | ')}`);

    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
