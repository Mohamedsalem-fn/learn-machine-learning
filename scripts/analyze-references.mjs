/**
 * -------------------------------------------------------------------------------
 * Author: Mohamed Salem (Expert AI Engineer & Automation Architect)
 * Focus: AI Engineering | Automation | LLMs | Agentic Systems | MLOps
 * Copyright (c) 2026. All Rights Reserved.
 * -------------------------------------------------------------------------------
 */

import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';

const SITES_DIR = path.resolve('references', 'sites');
const SHOTS_DIR = path.resolve('references', 'screenshots');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8'
};

function findChromiumExecutable() {
  const candidates = [
    '/home/elqary/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',
    '/home/elqary/.cache/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-linux64/chrome-headless-shell',
    '/snap/bin/chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium'
  ];
  return candidates.find((p) => existsSync(p));
}

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        let rel = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, '');
        if (!rel || rel.endsWith('/')) rel += 'index.html';
        const full = path.resolve(rootDir, rel);
        if (!full.startsWith(rootDir)) {
          res.writeHead(403).end('Forbidden');
          return;
        }
        let data;
        try {
          data = await readFile(full);
        } catch {
          data = await readFile(path.join(rootDir, 'index.html'));
        }
        const ext = path.extname(full).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(data);
      } catch (err) {
        res.writeHead(404).end(err.message);
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

function parseRootCssVars(cssText) {
  const rootMatch = cssText.match(/:root\s*\{([^}]+)\}/);
  const vars = {};
  if (!rootMatch) return vars;
  for (const pair of rootMatch[1].matchAll(/(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g)) {
    vars[pair[1]] = pair[2].trim();
  }
  return vars;
}

function parseStaticBundle(slug, html, cssFiles, jsFiles) {
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1] ?? '';
  const description = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i)?.[1] ?? '';
  const themeColor = html.match(/<meta\s+name=["']theme-color["']\s+content=["']([^"']+)["']/i)?.[1] ?? '';
  const author = html.match(/<meta\s+name=["']author["']\s+content=["']([^"']+)["']/i)?.[1] ?? '';
  const jsonLdMatch = html.match(/<script\s+type=["']application\/ld\+json["']>([\s\S]*?)<\/script>/i);
  let jsonLd = null;
  if (jsonLdMatch) {
    try {
      jsonLd = JSON.parse(jsonLdMatch[1]);
    } catch {
      jsonLd = null;
    }
  }

  const allCss = cssFiles.map((f) => f.content).join('\n');
  const cssVars = parseRootCssVars(allCss);
  const fontFamilies = [...new Set([...allCss.matchAll(/font-family:\s*([^;}{]+)/g)].map((m) => m[1].trim()))];

  const allJs = jsFiles.map((f) => f.content).join('\n');
  const navActions = [...new Set([...html.matchAll(/data-nav=["']([^"']+)["']/g)].map((m) => m[1]))];
  const hasThree = /OrthographicCamera|PerspectiveCamera|WebGLRenderer|VSMShadowMap/.test(allJs);
  const hasArtboardScale = html.match(/Math\.min\([^)]*\/\s*(\d+)\s*,[^)]*\/\s*(\d+)\)/);
  const languageChunks = jsFiles
    .map((f) => f.name)
    .filter((n) => /^assets\/[a-z]{2}(?:-[A-Z]{2})?-[A-Za-z0-9_-]+\.js$/.test(n));

  return {
    slug,
    title,
    description,
    themeColor,
    author,
    jsonLd,
    artboardSize: hasArtboardScale ? `${hasArtboardScale[1]}x${hasArtboardScale[2]}` : 'responsive',
    cssVars,
    fontFamilies: fontFamilies.slice(0, 12),
    navActions,
    hasThreeJS: hasThree,
    languageChunksCount: languageChunks.length,
    languageChunks: languageChunks.map((c) => c.replace(/^assets\//, '').split('-')[0])
  };
}

async function readFilesRecursive(dir, base = dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await readFilesRecursive(full, base)));
    } else {
      results.push({ rel: path.relative(base, full), full });
    }
  }
  return results;
}

async function inspectInBrowser(browser, slug, siteDir) {
  const { server, port } = await startStaticServer(siteDir);
  const url = `http://127.0.0.1:${port}/`;
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(
      () =>
        !document.documentElement.classList.contains('is-loading') &&
        !document.querySelector('#app')?.inert &&
        !document.querySelector('.loader:not(.is-done)'),
      { timeout: 45000 }
    ).catch(() => {});
    await page.waitForTimeout(1500);

    const domInfo = await page.evaluate(() => {
      const getTextList = (sel) =>
        [...document.querySelectorAll(sel)]
          .map((el) => el.innerText.replace(/\s+/g, ' ').trim())
          .filter(Boolean);

      const h1 = document.querySelector('h1')?.innerText?.replace(/\s+/g, ' ').trim() ?? '';
      const brandSub = document.querySelector('.brand-text p')?.innerText?.replace(/\s+/g, ' ').trim() ?? '';
      const tabs = getTextList('.tabs button, [role="tab"]');
      const sideLabels = getTextList('.side-nav .side-label, nav a');
      const lessonCards = getTextList('#lesson-list .lesson, .lesson-list .lesson, [data-id] .lesson-title');
      const lessonIds = [...document.querySelectorAll('#lesson-list [data-id], .lesson-list [data-id]')].map(
        (el) => el.dataset.id
      );
      const callouts = getTextList('.callout h3');
      const codeHeader = document.querySelector('.code-card header h2')?.innerText?.trim() ?? '';
      const schematicHeader = document.querySelector('.schematic-card h2, #schematic-card h2')?.innerText?.trim() ?? '';
      const progressText = document.querySelector('.progress-count, #progress-count')?.innerText?.trim() ?? '';
      const progressLabel = document.querySelector('.progress-label')?.innerText?.trim() ?? '';
      const credit = document.querySelector('.credit-text')?.innerText?.replace(/\s+/g, ' ').trim() ?? '';
      const hasCanvas = !!document.querySelector('canvas');
      const canvasRect = document.querySelector('canvas')?.getBoundingClientRect();
      const bodyBg = getComputedStyle(document.body).backgroundColor;
      const bodyFont = getComputedStyle(document.body).fontFamily;

      return {
        h1,
        brandSub,
        tabs,
        sideLabels,
        lessonCount: lessonCards.length || lessonIds.length,
        lessonCards,
        lessonIds,
        callouts,
        codeHeader,
        schematicHeader,
        progressLabel,
        progressText,
        credit,
        hasCanvas,
        canvasSize: canvasRect ? `${Math.round(canvasRect.width)}x${Math.round(canvasRect.height)}` : null,
        bodyBg,
        bodyFont
      };
    });

    await page.screenshot({ path: path.join(SHOTS_DIR, `${slug}.png`) });
    return { domInfo, runtimeErrors: errors };
  } finally {
    await page.close();
    server.close();
  }
}

async function main() {
  await mkdir(SHOTS_DIR, { recursive: true });
  const slugs = (await readdir(SITES_DIR, { withFileTypes: true }))
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const executablePath = findChromiumExecutable();
  console.log(`Using Chromium: ${executablePath ?? 'playwright default'}`);
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
  });

  const report = [];
  try {
    for (const slug of slugs) {
      const siteDir = path.join(SITES_DIR, slug);
      const indexPath = path.join(siteDir, 'index.html');
      if (!existsSync(indexPath)) {
        console.log(`Skipping ${slug}: no index.html found`);
        report.push({ slug, offlineOrMissing: true });
        continue;
      }
      const files = await readFilesRecursive(siteDir);
      const html = await readFile(indexPath, 'utf8');
      const cssFiles = [];
      const jsFiles = [];
      for (const f of files) {
        if (f.rel.endsWith('.css')) {
          cssFiles.push({ name: f.rel, content: await readFile(f.full, 'utf8') });
        } else if (f.rel.endsWith('.js') || f.rel.endsWith('.mjs')) {
          jsFiles.push({ name: f.rel, content: await readFile(f.full, 'utf8') });
        }
      }
      const staticAnalysis = parseStaticBundle(slug, html, cssFiles, jsFiles);
      const browserAnalysis = await inspectInBrowser(browser, slug, siteDir);
      const entry = { ...staticAnalysis, ...browserAnalysis };
      report.push(entry);
      console.log(
        `Analyzed ${slug}: "${entry.domInfo.h1 || entry.title}" | ` +
          `Lessons: ${entry.domInfo.lessonCount} | Tabs: [${entry.domInfo.tabs.join(', ')}] | ` +
          `ThreeJS: ${entry.hasThreeJS} | Errors: ${entry.runtimeErrors.length}`
      );
    }
  } finally {
    await browser.close();
  }

  await writeFile(
    path.resolve('docs', 'reference-analysis-data.json'),
    JSON.stringify(report, null, 2) + '\n'
  );
  console.log('\nSaved full extracted analysis to docs/reference-analysis-data.json and screenshots to references/screenshots/');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

