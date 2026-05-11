import { useEffect, useState } from "react";
import { DEFAULT_PRODUCTS, DEFAULT_SITE_CONTENT } from "../constants/defaults";
import { fetchContent } from "../services/contentService";
import type { Product, SiteContent } from "../types/domain";

export function useContent() {
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);

  useEffect(() => {
    const loadContent = async () => {
      try {
        const { products: fetchedProducts, siteContent: fetchedSiteContent } = await fetchContent();

        if (fetchedProducts) {
          setProducts(fetchedProducts);
        }

        if (fetchedSiteContent) {
          setSiteContent((prev) => ({ ...prev, ...fetchedSiteContent }));
        }
      } catch {
        // Fallback to defaults if custom JSON is not available.
      }
    };

    void loadContent();
  }, []);

  return { products, siteContent };
}
