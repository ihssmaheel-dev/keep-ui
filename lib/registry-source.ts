import fs from "node:fs";
import path from "node:path";

export function readRegistrySource(fileName: string): string {
  const safeName = fileName.replace(/^registry[/\\]/, "");
  const fullPath = path.join(process.cwd(), "registry", safeName);
  return fs.readFileSync(fullPath, "utf8");
}
