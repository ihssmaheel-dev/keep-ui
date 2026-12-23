import Link from "next/link";
import {
  registryCatalog,
  utilitiesCatalog,
  type RegistryCatalogItem,
} from "@/lib/site";

function CatalogGrid({ items }: { items: RegistryCatalogItem[] }) {
  const sorted = [...items].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="not-prose my-6 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
      {sorted.map((item) => (
        <Link
          key={item.slug}
          href={item.docsPath}
          className="group flex items-center gap-2 py-1 text-sm font-medium text-foreground/90 transition-colors hover:text-foreground"
        >
          <span className="underline-offset-4 group-hover:underline">
            {item.name}
          </span>
          {item.isNew ? (
            <span
              className="size-1.5 rounded-full bg-sky-500"
              title="New"
              aria-label="New"
            />
          ) : null}
        </Link>
      ))}
    </div>
  );
}

export function ComponentsDirectory() {
  return <CatalogGrid items={registryCatalog} />;
}

export function UtilitiesDirectory() {
  return <CatalogGrid items={utilitiesCatalog} />;
}
