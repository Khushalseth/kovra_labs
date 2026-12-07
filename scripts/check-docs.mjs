#!/usr/bin/env node
// Checks that every page in docs/nav.json exists, every page has a title,
// and every relative link between docs points at a real file.
// Used in CI:  node scripts/check-docs.mjs
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const docs = join(root, "docs");
const nav = JSON.parse(readFileSync(join(docs, "nav.json"), "utf8"));
const errors = [];

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".md") ? [p] : [];
  });

const listed = new Set();
for (const section of nav.sections) {
  for (const item of section.items) {
    const file = join(docs, `${item.path}.md`);
    listed.add(file);
    if (!existsSync(file)) errors.push(`nav.json lists ${item.path} but ${relative(root, file)} is missing`);
  }
}

for (const file of walk(docs)) {
  const rel = relative(root, file);
  const md = readFileSync(file, "utf8");
  if (!rel.endsWith("README.md") && !listed.has(file)) errors.push(`${rel} is not listed in docs/nav.json`);
  if (!/^#\s+\S/m.test(md)) errors.push(`${rel} has no "# Title" heading`);

  const withoutCode = md.replace(/```[\s\S]*?```/g, "");
  for (const [, href] of withoutCode.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|mailto:|#)/.test(href)) continue;
    const target = resolve(dirname(file), href.split("#")[0]);
    if (!existsSync(target)) errors.push(`${rel}: broken link -> ${href}`);
  }
}

if (errors.length) {
  console.error(`Docs check failed with ${errors.length} problem(s):\n` + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}
console.log(`Docs check passed: ${listed.size} pages, all links resolve.`);
