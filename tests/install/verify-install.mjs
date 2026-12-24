import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const rootDir = process.cwd();
const publicDir = path.join(rootDir, "public");
const shadcnEntry = path.join(rootDir, "node_modules", "shadcn", "dist", "index.js");

function startStaticServer(dir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || "/").split("?")[0];
      const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, "");
      const filePath = path.join(dir, safePath);
      if (!filePath.startsWith(dir) || !fs.existsSync(filePath)) {
        res.statusCode = 404;
        res.end("Not found");
        return;
      }
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      fs.createReadStream(filePath).pipe(res);
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

function run(cmd, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd,
      stdio: ["ignore", "inherit", "inherit"],
      shell: process.platform === "win32" && cmd !== process.execPath,
    });
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error(`Command timed out: ${cmd} ${args.join(" ")}`));
    }, 120_000);
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("exit", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`Command exited with code ${code}: ${cmd} ${args.join(" ")}`));
    });
  });
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function createNextFixture(dir) {
  writeJson(path.join(dir, "package.json"), {
    name: "fresh-next-fixture",
    private: true,
    packageManager: "pnpm@10.34.5",
    dependencies: {
      "@base-ui/react": "^1.10.0",
      "@ui-sdk/react": "^0.1.0-beta.26",
      "class-variance-authority": "^0.7.1",
      cn: "^0.5.2",
      next: "16.5.3",
      "radix-ui": "^1.9.1",
      react: "19.3.1",
      "react-dom": "19.3.1",
    },
    devDependencies: {
      "@types/react": "^19",
      "@types/react-dom": "^19",
      tailwindcss: "^4.3.3",
      typescript: "^5",
    },
  });

  fs.writeFileSync(path.join(dir, "pnpm-lock.yaml"), "lockfileVersion: '9.0'\n");

  writeJson(path.join(dir, "tsconfig.json"), {
    compilerOptions: {
      target: "ES2022",
      lib: ["dom", "dom.iterable", "esnext"],
      strict: true,
      noEmit: true,
      module: "esnext",
      moduleResolution: "bundler",
      jsx: "react-jsx",
      skipLibCheck: true,
      paths: { "@/*": ["./*"] },
    },
    include: ["**/*.ts", "**/*.tsx"],
  });

  fs.mkdirSync(path.join(dir, "app"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "app", "globals.css"),
    '@import "tailwindcss";\n',
  );
  fs.mkdirSync(path.join(dir, "lib"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "lib", "utils.ts"),
    'export { cn } from "cn";\n',
  );

  writeJson(path.join(dir, "components.json"), {
    $schema: "https://ui.shadcn.com/schema.json",
    style: "base-nova",
    rsc: true,
    tsx: true,
    tailwind: {
      config: "",
      css: "app/globals.css",
      baseColor: "neutral",
      cssVariables: true,
      prefix: "",
    },
    iconLibrary: "lucide",
    aliases: {
      components: "@/components",
      utils: "@/lib/utils",
      ui: "@/components/ui",
      lib: "@/lib",
      hooks: "@/hooks",
    },
  });
}

function createViteFixture(dir) {
  writeJson(path.join(dir, "package.json"), {
    name: "fresh-vite-fixture",
    private: true,
    type: "module",
    packageManager: "pnpm@10.34.5",
    dependencies: {
      "@base-ui/react": "^1.10.0",
      "@ui-sdk/react": "^0.1.0-beta.26",
      "class-variance-authority": "^0.7.1",
      cn: "^0.5.2",
      "radix-ui": "^1.9.1",
      react: "19.3.1",
      "react-dom": "19.3.1",
    },
    devDependencies: {
      "@types/react": "^19",
      "@types/react-dom": "^19",
      tailwindcss: "^4.3.3",
      typescript: "^5",
    },
  });

  fs.writeFileSync(path.join(dir, "pnpm-lock.yaml"), "lockfileVersion: '9.0'\n");

  writeJson(path.join(dir, "tsconfig.json"), {
    compilerOptions: {
      target: "ES2022",
      lib: ["dom", "dom.iterable", "esnext"],
      strict: true,
      noEmit: true,
      module: "esnext",
      moduleResolution: "bundler",
      jsx: "react-jsx",
      skipLibCheck: true,
      paths: { "@/*": ["./src/*"] },
    },
    include: ["src/**/*.ts", "src/**/*.tsx"],
  });

  fs.mkdirSync(path.join(dir, "src", "lib"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "src", "index.css"),
    '@import "tailwindcss";\n',
  );
  fs.writeFileSync(
    path.join(dir, "src", "lib", "utils.ts"),
    'export { cn } from "cn";\n',
  );

  writeJson(path.join(dir, "components.json"), {
    $schema: "https://ui.shadcn.com/schema.json",
    style: "base-nova",
    rsc: false,
    tsx: true,
    tailwind: {
      config: "",
      css: "src/index.css",
      baseColor: "neutral",
      cssVariables: true,
      prefix: "",
    },
    iconLibrary: "lucide",
    aliases: {
      components: "@/components",
      utils: "@/lib/utils",
      ui: "@/components/ui",
      lib: "@/lib",
      hooks: "@/hooks",
    },
  });
}

async function verifyTarget(name, setupFn, basePrefix, baseUrl) {
  const tempRoot = path.join(rootDir, ".tmp-install-test");
  fs.mkdirSync(tempRoot, { recursive: true });
  const tempDir = fs.mkdtempSync(path.join(tempRoot, `${name}-`));

  try {
    console.log(`\n==> Installing into fresh ${name} project (${tempDir})`);
    setupFn(tempDir);
    fs.writeFileSync(path.join(tempDir, "pnpm-workspace.yaml"), "packages: []\n");

    await run("pnpm", ["install", "--prefer-offline"], tempDir);

    const tscEntry = path.join(tempDir, "node_modules", "typescript", "bin", "tsc");
    for (const suffix of ["", "-radix", "-ui-sdk"]) {
      const urls = [
        `${baseUrl}/r/animated-diff${suffix}.json`,
        `${baseUrl}/r/change-review-bar${suffix}.json`,
        `${baseUrl}/r/history-scrubber${suffix}.json`,
        `${baseUrl}/r/undo-dock${suffix}.json`,
        `${baseUrl}/r/draft-recovery${suffix}.json`,
        `${baseUrl}/r/why-disabled${suffix}.json`,
        `${baseUrl}/r/what-if-field${suffix}.json`,
        `${baseUrl}/r/task-island${suffix}.json`,
        `${baseUrl}/r/repeat-my-edit${suffix}.json`,
        `${baseUrl}/r/paste-to-form${suffix}.json`,
        `${baseUrl}/r/copy-button${suffix}.json`,
      ];
      await run(process.execPath, [shadcnEntry, "add", ...urls, "-y", "--overwrite"], tempDir);

      for (const rel of [
        path.join(basePrefix, "components", "animated-diff.tsx"),
        path.join(basePrefix, "components", "change-review-bar.tsx"),
        path.join(basePrefix, "components", "history-scrubber.tsx"),
        path.join(basePrefix, "components", "undo-dock.tsx"),
        path.join(basePrefix, "components", "draft-recovery.tsx"),
        path.join(basePrefix, "components", "why-disabled.tsx"),
        path.join(basePrefix, "components", "what-if-field.tsx"),
        path.join(basePrefix, "components", "task-island.tsx"),
        path.join(basePrefix, "components", "repeat-my-edit.tsx"),
        path.join(basePrefix, "components", "paste-to-form.tsx"),
        path.join(basePrefix, "components", "copy-button.tsx"),
        path.join(basePrefix, "lib", "diff.ts"),
        path.join(basePrefix, "lib", "diff-view.tsx"),
        path.join(basePrefix, "lib", "change-review.tsx"),
        path.join(basePrefix, "lib", "history-scrubber.tsx"),
        path.join(basePrefix, "lib", "undo-dock.tsx"),
        path.join(basePrefix, "lib", "draft-recovery.tsx"),
        path.join(basePrefix, "lib", "why-disabled.tsx"),
        path.join(basePrefix, "lib", "what-if-field.tsx"),
        path.join(basePrefix, "lib", "task-island.tsx"),
        path.join(basePrefix, "lib", "repeat-my-edit.tsx"),
        path.join(basePrefix, "lib", "paste-to-form.tsx"),
        path.join(basePrefix, "hooks", "use-copy-action.ts"),
      ]) {
        const installedFile = path.join(tempDir, rel);
        if (!fs.existsSync(installedFile)) {
          throw new Error(`Expected installed file missing (${suffix || "base"}): ${installedFile}`);
        }
      }
      await run(process.execPath, [tscEntry, "--noEmit"], tempDir);
    }

    console.log(`✓ ${name} install + typecheck passed for Base UI, Radix UI, and UI SDK`);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
    if (fs.existsSync(tempRoot) && fs.readdirSync(tempRoot).length === 0) {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  }
}

async function main() {
  const registryPath = path.join(publicDir, "r", "registry.json");
  if (!fs.existsSync(registryPath)) {
    throw new Error("Run `pnpm registry:build` before running install tests.");
  }

  const { server, port } = await startStaticServer(publicDir);
  try {
    const baseUrl = `http://127.0.0.1:${port}`;
    await verifyTarget("nextjs", createNextFixture, "", baseUrl);
    await verifyTarget("vite", createViteFixture, "src", baseUrl);
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
