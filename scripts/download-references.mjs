/**
 * -------------------------------------------------------------------------------
 * Author: Mohamed Salem (Expert AI Engineer & Automation Architect)
 * Focus: AI Engineering | Automation | LLMs | Agentic Systems | MLOps
 * Copyright (c) 2026. All Rights Reserved.
 * -------------------------------------------------------------------------------
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';

const execFileAsync = promisify(execFile);

const SITES = [
  { slug: 'protocol-explorer', url: 'https://protocol-explorer-alpha.vercel.app/' },
  { slug: 'backcountry-101', url: 'https://backcountry-101.vercel.app/' },
  { slug: 'electronics-101', url: 'https://electronics-101-six.vercel.app/' },
  { slug: 'how-its-wired', url: 'https://how-its-wired.vercel.app/' },
  { slug: 'learn-esp32', url: 'https://learn-esp32.vercel.app/' },
  { slug: 'byte-sized-algorithms', url: 'https://byte-sized-algorithms.vercel.app/' },
  { slug: 'designed-to-scale', url: 'https://designed-to-scale.vercel.app/' }
];

const RESOURCE_RE =
  /\.(?:js|mjs|css|json|webmanifest|woff2?|ttf|ico|svg|png|jpe?g|webp|gif|glb|gltf|bin|hdr|exr|mp3|wav)(?:[?#].*)?$/i;

// Skip redundant secondary locale chunks (keep English + Arabic for RTL study)
const SKIP_SECONDARY_I18N_RE = /\/assets\/(?:i18n-[a-z]{2}(?:-[A-Z]{2})?(?:-later)?-|i18n\/)(?!ar(?:\.|-)en)/i;
const KEEP_LOCALE_RE = /(?:^|\/)(?:en|ar)(?:-|.)/i;

function extractCandidatePaths(text) {
  const found = new Set();
  const patterns = [
    /(?:src|href)=["']([^"']+)["']/g,
    /url\(\s*["']?([^)'"\s]+)["']?\s*\)/g,
    /["'`]([^"'`\s<>()]+)["'`]/g
  ];
  for (const regex of patterns) {
    for (const match of text.matchAll(regex)) {
      const value = match[1];
      if (!value || value.startsWith('data:') || value.startsWith('blob:')) continue;
      if (/^\.[a-z0-9]+$/i.test(value)) continue;
      if (RESOURCE_RE.test(value)) {
        found.add(value);
      }
    }
  }
  return [...found];
}

function shouldSkipLocaleAsset(pathname) {
  if (/\/assets\/i18n-(?!ar\b|en\b)[a-z]{2}(?:-[A-Z]{2})?(?:-later)?-/i.test(pathname)) return true;
  if (/\/assets\/i18n\/(?!ar\.|en\.)[a-z]{2}(?:-[A-Z]{2})?\.js$/i.test(pathname)) return true;
  if (/\/assets\/(?!ar-|en-)[a-z]{2}(?:-[A-Z]{2})?-[A-Za-z0-9_-]+\.js$/i.test(pathname)) {
    const base = path.basename(pathname).split('-')[0];
    if (['es', 'pt', 'fr', 'it', 'de', 'nl', 'pl', 'tr', 'id', 'vi', 'el', 'uk', 'ru', 'zh', 'ja', 'ko', 'hi', 'he'].includes(base)) {
      return true;
    }
  }
  return false;
}

function resolveCandidate(value, currentUrl, rootUrl) {
  try {
    if (value.startsWith('http://') || value.startsWith('https://')) {
      return new URL(value);
    }
    if (value.startsWith('//')) {
      return new URL(`${new URL(rootUrl).protocol}${value}`);
    }
    if (value.startsWith('/')) {
      return new URL(value, rootUrl);
    }
    if (value.startsWith('assets/') || value.startsWith('_next/')) {
      return new URL(value, rootUrl);
    }
    return new URL(value, currentUrl);
  } catch {
    return null;
  }
}

function rewriteLocalReferences(name, text) {
  if (name === 'index.html') {
    return text
      .replaceAll('href="/', 'href="./')
      .replaceAll('src="/', 'src="./');
  }
  if (name.endsWith('.css')) {
    return text
      .replaceAll('/assets/', './')
      .replaceAll('/_next/static/', '../');
  }
  if (name.endsWith('.js') || name.endsWith('.mjs')) {
    return text
      .replace(/([`"'])\/assets\//g, '$1./assets/')
      .replace(/([`"'])\/_next\//g, '$1./_next/');
  }
  return text;
}

async function fetchWithRetry(url, retries = 2) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const { stdout } = await execFileAsync(
        'curl',
        [
          '-4',
          '-sSL',
          '--max-time',
          '15',
          '-A',
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36',
          '-w',
          '\n__HTTP_STATUS__:%{http_code}',
          url.href
        ],
        { encoding: 'buffer', maxBuffer: 30 * 1024 * 1024 }
      );
      const marker = Buffer.from('\n__HTTP_STATUS__:');
      const idx = stdout.lastIndexOf(marker);
      const body = idx >= 0 ? stdout.subarray(0, idx) : stdout;
      const status = idx >= 0 ? Number(stdout.subarray(idx + marker.length).toString('utf8').trim()) : 200;
      return {
        ok: status >= 200 && status < 300,
        status,
        arrayBuffer: async () => body
      };
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

async function downloadSite({ slug, url: rootUrl }) {
  const root = new URL(rootUrl);
  const outDir = path.resolve('references', 'sites', slug);
  await mkdir(outDir, { recursive: true });

  const queue = [
    new URL('/', root),
    new URL('/robots.txt', root),
    new URL('/sitemap.xml', root)
  ];
  const seen = new Set();
  const externalAssets = new Set();
  const downloaded = [];
  const errors = [];

  async function processUrl(nextUrl) {
    const cleanHref = nextUrl.origin + nextUrl.pathname + nextUrl.search;
    if (seen.has(cleanHref)) return;
    seen.add(cleanHref);

    if (nextUrl.origin !== root.origin) {
      externalAssets.add(cleanHref);
      return;
    }

    if (shouldSkipLocaleAsset(nextUrl.pathname)) return;

    let response;
    try {
      response = await fetchWithRetry(nextUrl, 2);
    } catch (err) {
      errors.push({ url: cleanHref, error: err.message });
      return;
    }

    if (!response.ok) {
      if (!nextUrl.pathname.endsWith('robots.txt') && !nextUrl.pathname.endsWith('sitemap.xml')) {
        errors.push({ url: cleanHref, status: response.status });
      }
      return;
    }

    const bytes = Buffer.from(await response.arrayBuffer());
    const relPath = nextUrl.pathname === '/' ? 'index.html' : nextUrl.pathname.replace(/^\/+/, '');
    if (relPath.includes('..') || !relPath) return;

    let outputBytes = bytes;
    const isText = /\.(html?|js|mjs|css|json|webmanifest|xml|txt|svg)$/i.test(relPath);
    if (isText) {
      const rawText = bytes.toString('utf8');
      const candidates = extractCandidatePaths(rawText);
      for (const candidate of candidates) {
        const resolved = resolveCandidate(candidate, nextUrl, root);
        if (!resolved) continue;
        if (resolved.origin !== root.origin) {
          externalAssets.add(resolved.href);
        } else {
          const href = resolved.origin + resolved.pathname + resolved.search;
          if (!seen.has(href) && !shouldSkipLocaleAsset(resolved.pathname)) {
            queue.push(resolved);
          }
        }
      }
      const rewritten = rewriteLocalReferences(relPath, rawText);
      outputBytes = Buffer.from(rewritten, 'utf8');
    }

    const targetPath = path.join(outDir, ...relPath.split('/'));
    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFile(targetPath, outputBytes);

    downloaded.push({
      path: relPath,
      source: cleanHref,
      bytes: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex')
    });
  }

  while (queue.length > 0) {
    const batch = queue.splice(0, 6);
    await Promise.all(batch.map((u) => processUrl(u)));
  }

  const manifest = {
    slug,
    source: rootUrl,
    capturedAt: new Date().toISOString(),
    fileCount: downloaded.length,
    totalBytes: downloaded.reduce((sum, f) => sum + f.bytes, 0),
    externalAssets: [...externalAssets].sort(),
    errors,
    files: downloaded
  };

  await writeFile(
    path.join(outDir, 'snapshot-manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n'
  );

  return manifest;
}

async function main() {
  const args = process.argv.slice(2);
  const targets = args.length > 0 ? SITES.filter((s) => args.includes(s.slug)) : SITES;
  if (targets.length === 0) {
    console.error(`No matching slugs in: ${args.join(', ')}`);
    process.exit(1);
  }

  const summaryPath = path.resolve('references', 'download-summary.json');
  let existingSummary = [];
  try {
    existingSummary = JSON.parse(await readFile(summaryPath, 'utf8'));
  } catch {
    existingSummary = [];
  }
  const summaryMap = new Map(existingSummary.map((item) => [item.slug, item]));

  console.log(`Downloading offline study snapshots for: ${targets.map((t) => t.slug).join(', ')}\n`);
  for (const site of targets) {
    process.stdout.write(`-> ${site.slug} (${site.url}) ... `);
    const manifest = await downloadSite(site);
    console.log(
      `${manifest.fileCount} files (${(manifest.totalBytes / 1024).toFixed(1)} KB), ` +
        `${manifest.externalAssets.length} external refs, ${manifest.errors.length} errors`
    );
    summaryMap.set(manifest.slug, {
      slug: manifest.slug,
      url: manifest.source,
      fileCount: manifest.fileCount,
      totalKB: +(manifest.totalBytes / 1024).toFixed(1),
      externalAssets: manifest.externalAssets,
      errorCount: manifest.errors.length,
      errors: manifest.errors
    });
  }

  const merged = SITES.map((s) => summaryMap.get(s.slug)).filter(Boolean);
  await writeFile(summaryPath, JSON.stringify(merged, null, 2) + '\n');
  console.log('\nDone! Updated references/download-summary.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
