import { jsonLdScript } from "@/lib/json-ld";

/** Renders schema.org data as a JSON-LD script tag (server component). */
export function JsonLd({ data }: { data: object | object[] }) {
  const list = Array.isArray(data) ? data : [data];
  return (
    <>
      {list.map((d, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdScript(d) }}
        />
      ))}
    </>
  );
}
