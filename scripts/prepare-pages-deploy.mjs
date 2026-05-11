import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const openNextDir = path.join(projectRoot, ".open-next");
const outputDir = path.join(projectRoot, ".cloudflare-pages");
const routesTemplatePath = path.join(
  projectRoot,
  "cloudflare",
  "pages",
  "_routes.json"
);

const copies = [
  {
    from: path.join(openNextDir, "assets"),
    to: outputDir,
  },
  {
    from: path.join(openNextDir, "worker.js"),
    to: path.join(outputDir, "_worker.js"),
  },
  {
    from: path.join(openNextDir, "cloudflare"),
    to: path.join(outputDir, "cloudflare"),
  },
  {
    from: path.join(openNextDir, ".build"),
    to: path.join(outputDir, ".build"),
  },
  {
    from: path.join(openNextDir, "middleware"),
    to: path.join(outputDir, "middleware"),
  },
  {
    from: path.join(openNextDir, "server-functions"),
    to: path.join(outputDir, "server-functions"),
  },
];

async function copyItem(from, to) {
  await cp(from, to, {
    force: true,
    recursive: true,
  });
}

async function main() {
  await rm(outputDir, {
    force: true,
    recursive: true,
  });
  await mkdir(outputDir, { recursive: true });

  for (const item of copies) {
    await copyItem(item.from, item.to);
  }

  const routes = await readFile(routesTemplatePath, "utf8");
  await writeFile(path.join(outputDir, "_routes.json"), routes);
  await writeFile(
    path.join(outputDir, "wrangler.jsonc"),
    JSON.stringify(
      {
        $schema: "./node_modules/wrangler/config-schema.json",
        name: "goose-book",
        pages_build_output_dir: ".",
        compatibility_date: "2026-05-07",
        compatibility_flags: ["nodejs_compat", "global_fetch_strictly_public"],
        kv_namespaces: [
          {
            binding: "GOOSE_BOOK_SHARES",
            id: "f428eba11ecb4d57acaafd9ff7791b4f",
          },
        ],
      },
      null,
      2
    )
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
