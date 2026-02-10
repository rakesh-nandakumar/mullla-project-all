import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Minus, Plus, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/context/CartContext";
import { useProduct } from "@/hooks/useApi";

export default function ProductDetail() {
  const { productId } = useParams();
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const { data: product, isLoading, error } = useProduct(productId || "");

  if (isLoading) {
    return (
      <div className="container-custom py-16 flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container-custom py-16 text-center">
        <h1 className="font-display text-2xl font-semibold mb-4">
          Product Not Found
        </h1>
        <Button asChild variant="outline">
          <Link to="/collection">Back to Collection</Link>
        </Button>
      </div>
    );
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price);
  };

  const handleAddToCart = () => {
    addItem(product, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const incrementQuantity = () => setQuantity((q) => q + 1);
  const decrementQuantity = () => setQuantity((q) => Math.max(1, q - 1));

  return (
    <div className="container-custom py-8 md:py-12">
      {/* Back Link */}
      <Link
        to="/collection"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Collection
      </Link>

      <div className="grid md:grid-cols-2 gap-8 lg:gap-16">
        {/* Product Image */}
        <div className="aspect-[3/4] bg-muted rounded-lg overflow-hidden animate-fade-up">
          <img
            src={product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Product Info */}
        <div className="animate-fade-up" style={{ animationDelay: "100ms" }}>
          <div className="sticky top-28">
            <p className="text-sm text-muted-foreground uppercase tracking-wide mb-2">
              {product.category}
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-semibold mb-4">
              {product.name}
            </h1>
            <p className="text-2xl font-medium mb-6">
              {formatPrice(product.price)}
            </p>

            <p className="text-muted-foreground leading-relaxed mb-8">
              {product.description}
            </p>

            {/* Quantity Selector */}
            <div className="mb-6">
              <label className="text-sm font-medium mb-2 block">Quantity</label>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={decrementQuantity}
                  disabled={quantity <= 1}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-12 text-center font-medium">{quantity}</span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={incrementQuantity}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Stock Status */}
            {product.stock > 0 ? (
              <p className="text-sm text-status-approved mb-6">
                {product.stock < 10
                  ? `Only ${product.stock} left in stock`
                  : "In Stock"}
              </p>
            ) : (
              <p className="text-sm text-status-cancelled mb-6">Out of Stock</p>
            )}

            {/* Add to Cart Button */}
            <Button
              size="lg"
              className="w-full btn-accent text-base"
              onClick={handleAddToCart}
              disabled={product.stock === 0 || added}
            >
              {added ? (
                <>
                  <Check className="mr-2 h-5 w-5" />
                  Added to Cart
                </>
              ) : (
                "Add to Cart"
              )}
            </Button>

            {/* Additional Info */}
            <div className="mt-8 pt-8 border-t border-border space-y-4">
              <div className="flex items-start gap-4">
                <div>
                  <h4 className="text-sm font-medium">Free Shipping</h4>
                  <p className="text-sm text-muted-foreground">
                    On orders over $150
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div>
                  <h4 className="text-sm font-medium">Easy Returns</h4>
                  <p className="text-sm text-muted-foreground">
                    30-day return policy
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
