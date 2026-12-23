import { getInstallCommand, registryCatalog, siteConfig } from "@/lib/site";
import { source } from "@/lib/source";

export async function GET() {
  const baseUrl = siteConfig.url.replace(/\/$/, "");
  const docPages = source.getPages();

  const lines = [
    `# ${siteConfig.name}`,
    "",
    `> ${siteConfig.tagline}`,
    "",
    siteConfig.description,
    "",
    "## Registry Endpoints",
    "",
    `- Registry index: ${baseUrl}/r/registry.json`,
    ...registryCatalog.flatMap((item) => [
      `- ${item.name} (Base UI): ${baseUrl}/r/${item.slug}.json`,
      `- ${item.name} (Radix UI): ${baseUrl}/r/${item.slug}-radix.json`,
      `- ${item.name} (UI SDK): ${baseUrl}/r/${item.slug}-ui-sdk.json`,
    ]),
    "",
    "## Components",
    "",
    ...registryCatalog.map(
      (item) =>
        `- [${item.name}](${baseUrl}${item.docsPath}): ${item.description} Install: \`${getInstallCommand(item.slug)}\``,
    ),
    "",
    "## Documentation",
    "",
    ...docPages.map(
      (page) =>
        `- [${page.data.title}](${baseUrl}${page.url}): ${page.data.description ?? ""}`,
    ),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
