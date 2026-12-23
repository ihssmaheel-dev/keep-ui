import { notFound } from "next/navigation";
import { source } from "@/lib/source";

export async function GET(
  _req: Request,
  props: { params: Promise<{ slug?: string[] }> },
) {
  const { slug } = await props.params;
  const page = source.getPage(slug);
  if (!page) notFound();

  const text = await page.data.getText("processed");

  return new Response(text, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
    },
  });
}

export function generateStaticParams() {
  return source.generateParams();
}
