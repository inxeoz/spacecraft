#!/usr/bin/env node
/**
 * Validates that all interactive elements and important containers
 * in Hugo layout templates have data-testid attributes.
 *
 * Usage: node scripts/check-test-ids.cjs
 */

const fs = require("fs");
const path = require("path");

const LAYOUTS_DIR = path.join(
  __dirname,
  "..",
  "themes",
  "spacecraft",
  "layouts"
);

// Tags that MUST have a data-testid
const REQUIRED_TAGS = [
  "button",
  "input",
  "select",
  "textarea",
  "a",
  "details",
  "summary",
  "form",
  "nav",
  "table",
  "dialog",
  "section",
];

function getFile(relPath) {
  return relPath.replace(LAYOUTS_DIR + path.sep, "").replace(/\\/g, "/");
}

function findHtmlFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findHtmlFiles(full));
    } else if (entry.name.endsWith(".html")) {
      results.push(full);
    }
  }
  return results;
}

function stripNonVisible(content) {
  // Remove head, style, script, noscript blocks
  return content
    .replace(/<head[\s\S]*?<\/head>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, "");
}

function findOpeningTags(html, tagName) {
  const results = [];
  // Match opening tag: <tagname (followed by space, >, or newline)
  // Exclude self-closing and closing tags
  const regex = new RegExp(`<${tagName}(?=[\\s>])`, "gi");
  let match;
  while ((match = regex.exec(html)) !== null) {
    results.push(match.index);
  }
  return results;
}

function checkFile(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  const content = stripNonVisible(raw);
  const relPath = getFile(filePath);
  const issues = [];

  for (const tag of REQUIRED_TAGS) {
    const positions = findOpeningTags(content, tag);
    for (const pos of positions) {
      // Extract the opening tag by finding the matching closing >
      // Skip > characters inside quoted attributes
      const snippet = content.substring(pos, pos + 1000);
      let depth = 0;
      let inQuote = false;
      let quoteChar = "";
      let tagEnd = -1;
      for (let i = 0; i < snippet.length; i++) {
        const ch = snippet[i];
        if (inQuote) {
          if (ch === quoteChar && snippet[i - 1] !== "\\") inQuote = false;
        } else if (ch === '"' || ch === "'") {
          inQuote = true;
          quoteChar = ch;
        } else if (ch === ">") {
          tagEnd = i;
          break;
        }
      }
      if (tagEnd === -1) continue;
      const tagContent = snippet.substring(0, tagEnd);

      // Skip external links
      if (tag === "a" && /href="https?:\/\//.test(tagContent)) continue;

      if (!tagContent.includes("data-testid")) {
        const linesBefore = raw.substring(0, pos).split("\n");
        const lineNum = linesBefore.length;
        const lineContent = raw.split("\n")[lineNum - 1]?.trim() || "";
        issues.push({
          file: relPath,
          line: lineNum,
          tag,
          snippet: lineContent.substring(0, 80),
        });
      }
    }
  }

  return issues;
}

function findDuplicateTestIds(dir) {
  const htmlFiles = findHtmlFiles(dir);
  const duplicates = [];

  for (const filePath of htmlFiles) {
    const content = fs.readFileSync(filePath, "utf8");
    const relPath = getFile(filePath);

    // Track the current Hugo control-flow branch. Two identical literal IDs
    // in different branches never render on the same page, so they are fine;
    // duplicates inside one branch are real. Checking every template this way
    // avoids skipping the files that contain conditionals.
    let branch = "";
    let elseCount = 0;
    const seen = new Set();
    let last = 0;

    const collect = (text) => {
      const regex = /data-testid="([^"]*)"/g;
      let m;
      while ((m = regex.exec(text)) !== null) {
        const id = m[1];
        if (!id || id.includes("{{") || id.includes("}}")) continue; // dynamic ID
        const key = `${branch}\u0000${id}`;
        if (seen.has(key)) duplicates.push({ id, file: relPath });
        else seen.add(key);
      }
    };

    const action = /\{\{[\s\S]*?\}\}/g;
    let match;
    while ((match = action.exec(content)) !== null) {
      collect(content.slice(last, match.index));
      const directive = match[0].replace(/^\{\{[-~]?\s*|\s*[-~]?\}\}$/g, "").trim();
      if (/^(if|range|with)\b/.test(directive)) {
        branch += `|${directive}`;
      } else if (/^else\b/.test(directive)) {
        const open = branch.lastIndexOf("|");
        branch = (open === -1 ? "" : branch.slice(0, open)) + `|else${++elseCount}`;
      } else if (/^end\b/.test(directive)) {
        const open = branch.lastIndexOf("|");
        if (open !== -1) branch = branch.slice(0, open);
      }
      last = action.lastIndex;
    }
    collect(content.slice(last));
  }
  return duplicates;
}

// Main
const htmlFiles = findHtmlFiles(LAYOUTS_DIR);
let totalIssues = 0;

console.log(`\n  Checking ${htmlFiles.length} template files...\n`);

for (const file of htmlFiles) {
  const issues = checkFile(file);
  if (issues.length > 0) {
    for (const issue of issues) {
      console.log(
        `  MISSING  ${issue.file}:${issue.line}  <${issue.tag}>  ${issue.snippet}`
      );
      totalIssues++;
    }
  }
}

const duplicates = findDuplicateTestIds(LAYOUTS_DIR);
if (duplicates.length > 0) {
  console.log(`\n  DUPLICATE test IDs (same file):`);
  for (const { id, file } of duplicates) {
    console.log(`    "${id}" in ${file}`);
    totalIssues++;
  }
}

if (totalIssues === 0) {
  console.log("  All interactive elements have data-testid attributes.");
  console.log("  No duplicate test IDs found.\n");
  process.exit(0);
} else {
  console.log(`\n  ${totalIssues} issue(s) found.\n`);
  process.exit(1);
}
