import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { BrandMark } from "@/components/brand-mark";
import { siteConfig } from "@/lib/site";

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
          <BrandMark className="size-4" />
          <span>{siteConfig.name}</span>
        </span>
      ),
      url: "/",
    },
    links: [
      {
        text: "Docs",
        url: "/docs",
      },
      {
        text: "Components",
        url: "/docs/components",
      },
    ],
    githubUrl: siteConfig.githubUrl,
  };
}
