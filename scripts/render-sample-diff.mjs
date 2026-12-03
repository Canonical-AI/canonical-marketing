// Keeps two generated blocks on the marketing site in sync with their sources.
//
// 1. The before/after diff on /guides/track-changes-in-markdown is rendered from
//    public/downloads/markdown-spec-template/changes.diff, which
//    scripts/build-sample-template.sh produces with `git diff`.
// 2. The template shown on /templates/markdown-spec-template is rendered from
//    public/downloads/markdown-spec-template/TEMPLATE.md.
//
// Nothing in either block is typed by hand, so the pages cannot drift from the
// files people download.
//
// Usage: node scripts/render-sample-diff.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sampleDir = join(root, 'public/downloads/markdown-spec-template');

const escapeHtml = (line) =>
    line
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

const replaceBlock = (pagePath, startMarker, endMarker, html) => {
    const page = readFileSync(pagePath, 'utf8');
    const startAt = page.indexOf(startMarker);
    const endAt = page.indexOf(endMarker);
    if (startAt === -1 || endAt === -1 || endAt < startAt) {
        throw new Error(`missing ${startMarker} / ${endMarker} in ${pagePath}`);
    }
    const next =
        page.slice(0, startAt) +
        startMarker +
        '\n' +
        html +
        '\n' +
        page.slice(endAt);
    if (next !== page) {
        writeFileSync(pagePath, next);
        console.log(`updated ${pagePath}`);
    } else {
        console.log(`unchanged ${pagePath}`);
    }
};

// ── 1. The real diff ────────────────────────────────────────────────────────
const diff = readFileSync(join(sampleDir, 'changes.diff'), 'utf8').replace(
    /\n$/,
    '',
);
if (!diff.includes('@@ ')) {
    throw new Error('changes.diff is not a unified diff — rerun build-sample-template.sh');
}

const classify = (line) => {
    if (line.startsWith('diff ') || line.startsWith('index ')) return 'meta';
    if (line.startsWith('---') || line.startsWith('+++')) return 'meta';
    if (line.startsWith('@@')) return 'hunk';
    if (line.startsWith('+')) return 'add';
    if (line.startsWith('-')) return 'del';
    return 'ctx';
};

const diffRows = diff
    .split('\n')
    .map(
        (line) =>
            `<span class="dl ${classify(line)}">${escapeHtml(line) || ' '}</span>`,
    )
    .join('');

replaceBlock(
    join(root, 'public/guides/track-changes-in-markdown.html'),
    '<!-- sample-diff:start -->',
    '<!-- sample-diff:end -->',
    `<pre class="diff" aria-label="Unified diff between the first draft and the revised spec"><code>${diffRows}</code></pre>`,
);

// ── 2. The blank template ───────────────────────────────────────────────────
const template = readFileSync(join(sampleDir, 'TEMPLATE.md'), 'utf8').replace(
    /\n$/,
    '',
);

replaceBlock(
    join(root, 'public/templates/markdown-spec-template.html'),
    '<!-- template-body:start -->',
    '<!-- template-body:end -->',
    `<pre><code id="template-body">${escapeHtml(template)}</code></pre>`,
);
