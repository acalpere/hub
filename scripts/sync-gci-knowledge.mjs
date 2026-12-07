import { copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
copyFileSync(
  resolve(root, "frontend/src/gci/knowledge.json"),
  resolve(root, "src/acalpere/gci/knowledge.json"),
);
