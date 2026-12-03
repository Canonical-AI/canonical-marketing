// Verifies the built site: internal links resolve the way Firebase Hosting
// serves them (cleanUrls + rewrite), every page has one h1 and a matching
// canonical, the sitemap covers every indexable page, and every download is
// present with the contents the pages promise.
//
// Run after `npm run build`: node scripts/check-site.mjs
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const ORIGIN = 'https://canonic-ai.com';

const failures = [];
const warnings = [];
const fail = (msg) => failures.push(msg);
const warn = (msg) => warnings.push(msg);

const walk = (dir) => {
    const out = [];
    for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) out.push(...walk(full));
        else out.push(full);
    }
    return out;
};

const files = walk(dist);
const htmlFiles = files.filter((f) => f.endsWith('.html'));

// ── Firebase cleanUrls mapping ──────────────────────────────────────────────
// /docs/quickstart  -> dist/docs/quickstart.html
// /docs/            -> dist/docs/index.html
// /logo.svg         -> dist/logo.svg
const resolvePath = (pathname) => {
    const clean = pathname.replace(/\/+$/, '');
    const candidates = [];
    if (clean === '') candidates.push(join(dist, 'index.html'));
    const base = join(dist, clean);
    candidates.push(base);
    candidates.push(`${base}.html`);
    candidates.push(join(base, 'index.html'));
    return candidates.find((c) => existsSync(c) && statSync(c).isFile());
};

const decodeEntities = (s) =>
    s
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");

const attrValues = (html, attr) => [
    ...html.matchAll(new RegExp(`${attr}\\s*=\\s*"([^"]*)"`, 'gi')),
].map((m) => decodeEntities(m[1]));

const textOf = (html, tag) => {
    const m = html.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
    return m ? decodeEntities(m[1].replace(/\s+/g, ' ').trim()) : null;
};

const idsIn = (html) =>
    new Set(
        [...html.matchAll(/\sid\s*=\s*"([^"]+)"/gi)].map((m) => m[1]),
    );

const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
const sitemapLocs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
    m[1].trim(),
);

// ── Per-page checks ─────────────────────────────────────────────────────────
for (const file of htmlFiles) {
    const rel = relative(dist, file);
    // The SPA shell is the only page allowed to be served for arbitrary paths.
    const html = readFileSync(file, 'utf8');
    const where = rel;

    const title = textOf(html, 'title');
    if (!title) fail(`${where}: no <title>`);
    if (title && title.length > 70) warn(`${where}: title is ${title.length} chars`);

    const desc = html.match(
        /<meta[^>]+name="description"[^>]+content="([^"]*)"/i,
    )?.[1];
    const description = desc ? decodeEntities(desc) : null;
    if (!description) fail(`${where}: no meta description`);
    if (description && (description.length < 60 || description.length > 175))
        warn(`${where}: description is ${description.length} chars`);

    const robots = html.match(/<meta[^>]+name="robots"[^>]+content="([^"]*)"/i);
    if (!robots) fail(`${where}: no robots meta`);
    else if (!/index/.test(robots[1])) fail(`${where}: robots is "${robots[1]}"`);

    const canonical = html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i);
    if (!canonical) {
        fail(`${where}: no canonical`);
    } else {
        const href = decodeEntities(canonical[1]);
        const expectedPath =
            rel === 'index.html'
                ? '/'
                : '/' + rel.replace(/\.html$/, '').replace(/\/index$/, '/');
        const expected = `${ORIGIN}${expectedPath === '//' ? '/' : expectedPath}`;
        if (href !== expected) fail(`${where}: canonical ${href} != ${expected}`);
        if (rel !== 'index.html' && !sitemapLocs.includes(href))
            fail(`${where}: canonical ${href} missing from sitemap.xml`);
        if (href.endsWith('.html'))
            fail(`${where}: canonical points at .html, cleanUrls will redirect`);
    }

    const h1s = (html.match(/<h1[\s>]/gi) || []).length;
    if (h1s !== 1) fail(`${where}: ${h1s} <h1> elements`);

    // JSON-LD must parse.
    for (const m of html.matchAll(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
    )) {
        try {
            JSON.parse(m[1]);
        } catch (e) {
            fail(`${where}: invalid JSON-LD (${e.message})`);
        }
    }

    const ids = idsIn(html);

    // Links and asset references.
    for (const href of [...attrValues(html, 'href'), ...attrValues(html, 'src')]) {
        if (!href) continue;
        if (/^(https?:|mailto:|data:)/i.test(href)) continue;
        if (href.startsWith('#')) {
            const id = href.slice(1);
            if (id && !ids.has(id))
                fail(`${where}: anchor ${href} has no target id`);
            continue;
        }
        const [pathname, hash] = href.split('#');
        const cleanPath = pathname.split('?')[0] || '/';
        const target = resolvePath(cleanPath);
        if (!target) {
            fail(`${where}: broken internal link ${href}`);
            continue;
        }
        if (hash) {
            const targetHtml = target.endsWith('.html')
                ? readFileSync(target, 'utf8')
                : null;
            if (targetHtml && !idsIn(targetHtml).has(hash))
                fail(`${where}: ${href} — id "${hash}" not in ${relative(dist, target)}`);
        }
    }
}

// ── Sitemap coverage ────────────────────────────────────────────────────────
const indexable = htmlFiles
    .map((f) => relative(dist, f))
    .filter((rel) => rel !== 'index.html')
    .map(
        (rel) =>
            `${ORIGIN}/${rel.replace(/\.html$/, '').replace(/\/index$/, '/')}`,
    );
for (const url of sitemapLocs) {
    if (!resolvePath(url.replace(ORIGIN, '') || '/'))
        fail(`sitemap: ${url} does not resolve to a file in dist`);
}
for (const url of indexable) {
    if (!sitemapLocs.includes(url)) fail(`sitemap: missing ${url}`);
}
for (const loc of sitemapLocs) {
    if (loc.endsWith('.html')) fail(`sitemap: ${loc} should be a clean URL`);
}

// ── Downloads ───────────────────────────────────────────────────────────────
const zipPath = join(dist, 'downloads/markdown-spec-template.zip');
if (!existsSync(zipPath)) fail('downloads: sample zip missing from dist');
else {
    const listed = readFileSync(zipPath, 'latin1').match(/PK\x03\x04/g) || [];
    if (listed.length < 5)
        warn(`downloads: zip lists ${listed.length} local entries`);
}
for (const required of [
    'downloads/markdown-spec-template/README.md',
    'downloads/markdown-spec-template/SPEC.md',
    'downloads/markdown-spec-template/TEMPLATE.md',
    'downloads/markdown-spec-template/changes.diff',
    'downloads/markdown-spec-template/revisions/01-first-draft.md',
    'downloads/markdown-spec-template/revisions/02-review-ready.md',
]) {
    if (!existsSync(join(dist, required))) fail(`downloads: missing ${required}`);
}

// The diff published on the guide must be the diff people download.
const guide = readFileSync(
    join(dist, 'guides/track-changes-in-markdown.html'),
    'utf8',
);
const diffFile = readFileSync(
    join(dist, 'downloads/markdown-spec-template/changes.diff'),
    'utf8',
);
const rendered = [...guide.matchAll(/<span class="dl [a-z]+">([\s\S]*?)<\/span>/g)]
    .map((m) => decodeEntities(m[1]))
    .join('\n');
if (rendered.trim() !== diffFile.replace(/\n$/, '').trim())
    fail('guide: embedded diff does not match changes.diff — run npm run sample:build');

// ── Report ──────────────────────────────────────────────────────────────────
console.log(
    `checked ${htmlFiles.length} pages, ${sitemapLocs.length} sitemap URLs, ${files.length} files`,
);
for (const w of warnings) console.log(`warn  ${w}`);
if (failures.length) {
    for (const f of failures) console.log(`FAIL  ${f}`);
    console.log(`\n${failures.length} failure(s)`);
    process.exit(1);
}
console.log('all checks passed');
