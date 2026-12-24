import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@/lib/diff": path.resolve(import.meta.dirname, "registry/lib/diff.ts"),
      "@/lib/diff-view": path.resolve(import.meta.dirname, "registry/lib/diff-view.tsx"),
      "@/lib/change-review": path.resolve(import.meta.dirname, "registry/lib/change-review.tsx"),
      "@/lib/history-scrubber": path.resolve(import.meta.dirname, "registry/lib/history-scrubber.tsx"),
      "@/lib/undo-dock": path.resolve(import.meta.dirname, "registry/lib/undo-dock.tsx"),
      "@/lib/draft-recovery": path.resolve(import.meta.dirname, "registry/lib/draft-recovery.tsx"),
      "@/lib/why-disabled": path.resolve(import.meta.dirname, "registry/lib/why-disabled.tsx"),
      "@/lib/what-if-field": path.resolve(import.meta.dirname, "registry/lib/what-if-field.tsx"),
      "@/lib/task-island": path.resolve(import.meta.dirname, "registry/lib/task-island.tsx"),
      "@/lib/repeat-my-edit": path.resolve(import.meta.dirname, "registry/lib/repeat-my-edit.tsx"),
      "@/lib/paste-to-form": path.resolve(import.meta.dirname, "registry/lib/paste-to-form.tsx"),
      "@/hooks/use-copy-action": path.resolve(import.meta.dirname, "registry/hooks/use-copy-action.ts"),
      "@": path.resolve(import.meta.dirname, "."),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/unit/**/*.test.{ts,tsx}"],
  },
});
