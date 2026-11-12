/** JSON-LD for a script tag. Escapes `<` so the payload cannot close the script. */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
