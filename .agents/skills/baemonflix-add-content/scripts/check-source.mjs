// Run from the repository root. This check reads local records only.
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const [url, handle] = process.argv.slice(2);
if (!url) {
  console.error("Usage: node check-source.mjs <https-url> [verified-handle]");
  process.exit(1);
}

// Use the project's own resolver for URL aliases, account checks and duplicate keys.
const project = createRequire(resolve("package.json"));
const astro = createRequire(project.resolve("astro"));
const { load, dump, JSON_SCHEMA } = astro("js-yaml");
const { runnerImport } = await import(astro.resolve("vite"));
const { module: { getContentProvider } } = await runnerImport("./src/lib/providers/index.ts");

function records(collection) {
  const base = `src/content/${collection}`;
  const extensions = collection === "videos" ? /\.(ya?ml|md)$/ : /\.ya?ml$/;
  return readdirSync(base, { recursive: true }).filter(name => extensions.test(name)).map(name => {
    const path = `${base}/${name}`;
    const text = readFileSync(path, "utf8");
    const yaml = name.endsWith(".md") ? /^---\r?\n([\s\S]*?)\r?\n---\s*$/m.exec(text)?.[1] : text;
    if (!yaml) throw new Error(`Missing metadata in ${path}`);
    return { path, data: load(yaml, { schema: JSON_SCHEMA }) };
  });
}

const publishers = records("publishers").map(record => record.data);
const providers = new Map(publishers.map(publisher => [publisher.id, getContentProvider(publisher)]));
const existing = new Map();
for (const { path, data } of [...records("videos"), ...records("photos")]) {
  const { key } = providers.get(data.source.publisher).resolveSource(data.source);
  existing.set(key, { existing: path, id: data.id, status: data.status });
}

const verifiedHandle = handle?.replace(/^@/, "").toLowerCase();
const matches = [];
for (const publisher of publishers) {
  const resolver = providers.get(publisher.id);
  for (const [provider, accounts] of Object.entries(publisher.accounts)) {
    const candidate = { provider, publisher: publisher.id, url };
    // YouTube and Instagram post URLs lack a handle. A known handle lets the
    // resolver compute a duplicate key, but cannot establish authorship.
    const needsHandle = provider === "youtube" || provider === "instagram";
    if (needsHandle) candidate.account = accounts[0];
    if (!resolver.validateSource(candidate)) continue;
    const resolved = resolver.resolveSource(candidate);
    if (existing.has(resolved.key)) {
      console.log(dump(existing.get(resolved.key)));
      process.exit(0);
    }

    const source = { provider, publisher: publisher.id };
    if (needsHandle) {
      const account = accounts.find(value => value.toLowerCase() === verifiedHandle);
      if (!account) continue;
      source.account = account;
    }
    if (provider === "youtube") source.id = resolved.key.slice("youtube:".length);
    else source.url = resolved.url;
    matches.push(source);
  }
}

if (matches.length !== 1) {
  console.error(matches.length
    ? "Multiple publishers match. Verify the original account and publisher."
    : "Check the URL, publisher and verified account. New YouTube and Instagram posts require a handle.");
  process.exit(1);
}
console.log(dump({ source: matches[0] }, { lineWidth: -1 }));
