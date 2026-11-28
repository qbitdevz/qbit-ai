import { readFileSync } from "node:fs";

export const DEFAULT_CATALOG_FILE = new URL("../data/products.json", import.meta.url);

export function loadCatalog(file = DEFAULT_CATALOG_FILE) {
  const products = JSON.parse(readFileSync(file, "utf8"));
  return new Map(products.map((p) => [p.sku, p]));
}
