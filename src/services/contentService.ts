import type { Product, SiteContent } from "../types/domain";

export async function fetchContent(): Promise<{
  products?: Product[];
  siteContent?: SiteContent;
}> {
  const [productsRes, contentRes] = await Promise.all([
    fetch("/data/products.json", { cache: "no-store" }),
    fetch("/data/site-content.json", { cache: "no-store" }),
  ]);

  const result: {
    products?: Product[];
    siteContent?: SiteContent;
  } = {};

  if (productsRes.ok) {
    const productsData = (await productsRes.json()) as Product[];
    if (Array.isArray(productsData) && productsData.length > 0) {
      result.products = productsData;
    }
  }

  if (contentRes.ok) {
    result.siteContent = (await contentRes.json()) as SiteContent;
  }

  return result;
}
