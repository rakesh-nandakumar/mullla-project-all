import { Link } from "react-router-dom";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductGrid } from "@/components/products/ProductGrid";
import { useProducts } from "@/hooks/useApi";

export default function Home() {
  const {
    data: products,
    isLoading,
    error,
  } = useProducts({ featured: true, enabled: true, limit: 4 });
  const featuredProducts = products || [];

  return (
    <div>
      {/* Hero Section */}
      <section className="gradient-hero">
        <div className="container-custom py-20 md:py-32">
          <div className="max-w-2xl mx-auto text-center animate-fade-up">
            <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-semibold tracking-tight">
              Curated for
              <span className="block text-accent">Modern Living</span>
            </h1>
            <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-xl mx-auto">
              Discover timeless pieces crafted with intention. Quality
              materials, thoughtful design, and lasting beauty.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" className="btn-accent text-base">
                <Link to="/collection">
                  View Full Collection
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="container-custom py-16 md:py-24">
        <div className="flex items-center justify-between mb-8">
          <h2 className="font-display text-2xl md:text-3xl font-semibold">
            Featured
          </h2>
          <Link
            to="/collection"
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
          >
            View All
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <ProductGrid products={featuredProducts} />
      </section>

      {/* Category Highlights */}
      <section className="container-custom pb-16 md:pb-24">
        <div className="grid md:grid-cols-2 gap-6">
          <Link
            to="/collection?category=clothing"
            className="group relative aspect-[4/3] bg-secondary rounded-lg overflow-hidden"
          >
            <div className="absolute inset-0 bg-primary/60 flex items-center justify-center transition-all group-hover:bg-primary/70">
              <div className="text-center text-primary-foreground">
                <h3 className="font-display text-2xl md:text-3xl font-semibold">
                  Clothing
                </h3>
                <p className="mt-2 text-primary-foreground/80">
                  Wardrobe essentials
                </p>
              </div>
            </div>
          </Link>
          <Link
            to="/collection?category=accessories"
            className="group relative aspect-[4/3] bg-secondary rounded-lg overflow-hidden"
          >
            <div className="absolute inset-0 bg-accent/80 flex items-center justify-center transition-all group-hover:bg-accent/90">
              <div className="text-center text-accent-foreground">
                <h3 className="font-display text-2xl md:text-3xl font-semibold">
                  Accessories
                </h3>
                <p className="mt-2 text-accent-foreground/80">
                  Finishing touches
                </p>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* Value Props */}
      <section className="bg-secondary py-16 md:py-20">
        <div className="container-custom">
          <div className="grid md:grid-cols-3 gap-8 text-center">
            <div className="animate-fade-up" style={{ animationDelay: "0ms" }}>
              <h3 className="font-display text-lg font-semibold mb-2">
                Free Shipping
              </h3>
              <p className="text-sm text-muted-foreground">
                On orders over $150
              </p>
            </div>
            <div
              className="animate-fade-up"
              style={{ animationDelay: "100ms" }}
            >
              <h3 className="font-display text-lg font-semibold mb-2">
                Easy Returns
              </h3>
              <p className="text-sm text-muted-foreground">
                30-day return policy
              </p>
            </div>
            <div
              className="animate-fade-up"
              style={{ animationDelay: "200ms" }}
            >
              <h3 className="font-display text-lg font-semibold mb-2">
                Secure Payment
              </h3>
              <p className="text-sm text-muted-foreground">
                Cash on delivery available
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
