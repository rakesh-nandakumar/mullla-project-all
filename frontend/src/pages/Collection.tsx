import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { ProductGrid } from "@/components/products/ProductGrid";
import { CategoryTabs } from "@/components/products/CategoryTabs";
import { useProducts, useCategories } from "@/hooks/useApi";
import { Category } from "@/types";

export default function Collection() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get("category") || "all";
  const [activeCategory, setActiveCategory] = useState(categoryParam);

  const { data: products = [], isLoading: productsLoading } = useProducts({
    enabled: true,
  });
  const { data: apiCategories = [], isLoading: categoriesLoading } =
    useCategories();

  // Add "All" category to the list
  const categories: Category[] = useMemo(() => {
    const allCategory: Category = {
      id: "all",
      name: "All",
      slug: "all",
      description: "Browse our complete collection",
    };
    return [allCategory, ...apiCategories];
  }, [apiCategories]);

  useEffect(() => {
    setActiveCategory(categoryParam);
  }, [categoryParam]);

  const handleCategoryChange = (slug: string) => {
    setActiveCategory(slug);
    if (slug === "all") {
      setSearchParams({});
    } else {
      setSearchParams({ category: slug });
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      if (!product.enabled) return false;
      if (activeCategory === "all") return true;
      return product.category === activeCategory;
    });
  }, [products, activeCategory]);

  const activeLabel =
    categories.find((c) => c.slug === activeCategory)?.name || "All";
  const isLoading = productsLoading || categoriesLoading;

  return (
    <div className="container-custom py-8 md:py-12">
      {/* Header */}
      <div className="mb-8 md:mb-12">
        <h1 className="font-display text-3xl md:text-4xl font-semibold mb-4">
          {activeLabel === "All" ? "Our Collection" : activeLabel}
        </h1>
        <p className="text-muted-foreground max-w-2xl">
          {categories.find((c) => c.slug === activeCategory)?.description ||
            "Browse our complete collection of curated essentials."}
        </p>
      </div>

      {/* Category Filter */}
      <div className="mb-8">
        <CategoryTabs
          categories={categories}
          activeCategory={activeCategory}
          onCategoryChange={handleCategoryChange}
        />
      </div>

      {/* Product Grid */}
      <ProductGrid products={filteredProducts} />
    </div>
  );
}
