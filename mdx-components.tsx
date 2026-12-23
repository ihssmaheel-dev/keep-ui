import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import {
  DataAttributesTable,
  KeyboardShortcutsTable,
  PackageCommand,
  ReleaseMeta,
} from "@/components/docs-blocks";

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...defaultMdxComponents,
    DataAttributesTable,
    KeyboardShortcutsTable,
    PackageCommand,
    ReleaseMeta,
    ...components,
  };
}
