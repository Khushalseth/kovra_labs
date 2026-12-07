#!/usr/bin/env node
// Builds docs/search-index.json from docs/nav.json and the Markdown files.
// Run after editing docs:  node scripts/build-search-index.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const nav = JSON.parse(readFileSync(join(root, "docs/nav.json"), "utf8"));

const strip = (md) =>
  md
    .replace(/```[\s\S]*?```/g, " ")          // code blocks
    .replace(/^#{1,6}\s+/gm, "")               // heading markers
    .replace(/^>\s?\[!\w+\]\s*$/gm, "")        // alert markers
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1") // links and images
    .replace(/[`*_>|#-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const index = [];
for (const section of nav.sections) {
  for (const item of section.items) {
    const md = readFileSync(join(root, "docs", `${item.path}.md`), "utf8");
    const headings = [...md.matchAll(/^#{2,3}\s+(.+)$/gm)].map((m) => m[1].replace(/`/g, ""));
    index.push({
      path: item.path,
      title: item.title,
      section: section.title,
      headings,
      text: strip(md.replace(/^#\s+.+$/m, "")).slice(0, 6000),
    });
  }
}

writeFileSync(join(root, "docs/search-index.json"), JSON.stringify(index));
console.log(`search-index.json: ${index.length} pages`);
