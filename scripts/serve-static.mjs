import http from "node:http";
import { existsSync, createReadStream } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../out");
const port = Number(process.argv[2] ?? "3005");

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function resolveFilePath(urlPath) {
  const cleanPath = urlPath.split("?")[0] || "/";
  if (cleanPath === "/") {
    return path.join(root, "index.html");
  }

  const pathname = cleanPath.replace(/^\/+/, "");
  const directFile = path.join(root, pathname);
  if (existsSync(directFile) && !directFile.endsWith(path.sep)) {
    return directFile;
  }

  const htmlFile = path.join(root, `${pathname}.html`);
  if (existsSync(htmlFile)) {
    return htmlFile;
  }

  const folderIndex = path.join(root, pathname, "index.html");
  if (existsSync(folderIndex)) {
    return folderIndex;
  }

  return path.join(root, "404.html");
}

const server = http.createServer((request, response) => {
  const filePath = resolveFilePath(request.url ?? "/");
  const extension = path.extname(filePath);
  const contentType = MIME_TYPES[extension] ?? "application/octet-stream";
  const statusCode = filePath.endsWith("404.html") ? 404 : 200;

  response.writeHead(statusCode, {
    "Content-Type": contentType,
  });

  createReadStream(filePath).pipe(response);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Static export server running at http://127.0.0.1:${port}`);
});
