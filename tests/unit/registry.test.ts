import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

interface RegistryFileEntry {
  path: string;
  type: string;
  content?: string;
}

interface RegistryItem {
  name: string;
  type: string;
  files: RegistryFileEntry[];
}

interface RegistryManifest {
  $schema: string;
  name: string;
  homepage: string;
  items: RegistryItem[];
}

describe("registry manifest", () => {
  const rootDir = process.cwd();
  const registryPath = path.join(rootDir, "registry.json");
  const publicDir = path.join(rootDir, "public", "r");

  it("declares valid items without inline file content", () => {
    const manifest = JSON.parse(
      fs.readFileSync(registryPath, "utf8"),
    ) as RegistryManifest;

    expect(manifest.name.length).toBeGreaterThan(0);
    expect(manifest.items.length).toBeGreaterThan(0);

    for (const item of manifest.items) {
      expect(item.files.length).toBeGreaterThan(0);
      for (const file of item.files) {
        expect(file.content).toBeUndefined();
        expect(fs.existsSync(path.join(rootDir, file.path))).toBe(true);
      }
    }
  });

  it("has matching flat JSON outputs under public/r/", () => {
    const manifest = JSON.parse(
      fs.readFileSync(registryPath, "utf8"),
    ) as RegistryManifest;

    expect(fs.existsSync(path.join(publicDir, "registry.json"))).toBe(true);

    for (const item of manifest.items) {
      const builtPath = path.join(publicDir, `${item.name}.json`);
      expect(fs.existsSync(builtPath)).toBe(true);

      const builtItem = JSON.parse(fs.readFileSync(builtPath, "utf8")) as {
        name: string;
        files: { content?: string }[];
      };
      expect(builtItem.name).toBe(item.name);
      expect(builtItem.files.every((f) => typeof f.content === "string")).toBe(
        true,
      );
    }
  });
});
