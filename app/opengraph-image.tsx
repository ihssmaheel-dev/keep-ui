import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/site";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          backgroundColor: "#080808",
          color: "#fafafa",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            fontSize: "24px",
            color: "#a1a1aa",
          }}
        >
          <span>{siteConfig.name}</span>
          <span>·</span>
          <span>{siteConfig.concept}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 600,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              maxWidth: "960px",
            }}
          >
            {siteConfig.headline}
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#a1a1aa",
              maxWidth: "860px",
            }}
          >
            {`${siteConfig.tagline} ${siteConfig.description}`}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            fontSize: "22px",
            color: "#d4d4d8",
            fontFamily: "monospace",
          }}
        >
          {`npx shadcn@latest add ${siteConfig.url}/r/copy-button.json`}
        </div>
      </div>
    ),
    size,
  );
}
