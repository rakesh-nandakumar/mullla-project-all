import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Banknote,
  Building2,
  Wallet,
  CreditCard,
  Smartphone,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useCart } from "@/context/CartContext";
import { useCheckout } from "@/context/CheckoutContext";
import { useCreateOrder } from "@/hooks/useApi";
import paymentMethodsData from "@/data/paymentMethods.json";
import { PaymentMethod } from "@/types";
import { cn } from "@/lib/utils";

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Banknote,
  Building2,
  Wallet,
  CreditCard,
  Smartphone,
};

export default function Checkout() {
  const navigate = useNavigate();
  const { items, subtotal, clearCart } = useCart();
  const {
    checkoutData,
    updateCheckoutData,
    currentStep,
    setCurrentStep,
    resetCheckout,
  } = useCheckout();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const paymentMethods = paymentMethodsData as PaymentMethod[];

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price);
  };

  const shipping = subtotal >= 150 ? 0 : 15;
  const total = subtotal + shipping;

  if (items.length === 0) {
    return (
      <div className="container-custom py-16 text-center">
        <h1 className="font-display text-2xl font-semibold mb-4">
          Your cart is empty
        </h1>
        <Button asChild className="btn-accent">
          <Link to="/collection">Browse Collection</Link>
        </Button>
      </div>
    );
  }

  const handleInputChange = (
    field: string,
    value: string,
    section: "customer" | "shippingAddress" | "billingAddress",
  ) => {
    if (section === "customer") {
      updateCheckoutData({
        customer: { ...checkoutData.customer, [field]: value },
      });
    } else if (section === "shippingAddress") {
      updateCheckoutData({
        shippingAddress: { ...checkoutData.shippingAddress, [field]: value },
      });
    } else {
      updateCheckoutData({
        billingAddress: { ...checkoutData.billingAddress, [field]: value },
      });
    }
  };

  const isStep1Valid = () => {
    const { customer, shippingAddress } = checkoutData;
    return (
      customer.name &&
      customer.email &&
      customer.phone &&
      shippingAddress.street &&
      shippingAddress.city &&
      shippingAddress.state &&
      shippingAddress.zipCode &&
      shippingAddress.country
    );
  };

  const handlePlaceOrder = async () => {
    setIsSubmitting(true);

    try {
      const orderData = {
        customer: checkoutData.customer,
        shippingAddress: checkoutData.shippingAddress,
        billingAddress: checkoutData.sameAsShipping
          ? checkoutData.shippingAddress
          : checkoutData.billingAddress,
        items: items.map((item) => ({
          productId: item.product.id,
          name: item.product.name,
          price: item.product.price,
          quantity: item.quantity,
        })),
        subtotal,
        shipping,
        total,
        paymentMethod: checkoutData.paymentMethod || "cash_on_delivery",
      };

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderData),
      });

      const result = await response.json();

      if (result.success && result.data) {
        // Clear cart and checkout data
        clearCart();
        resetCheckout();
        // Navigate to confirmation with actual order number
        navigate(`/order-confirmation/${result.data.orderNumber}`);
      } else {
        alert(result.message || "Failed to place order. Please try again.");
        setIsSubmitting(false);
      }
    } catch (error) {
      console.error("Order error:", error);
      alert("Failed to place order. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container-custom py-8 md:py-12">
      <Link
        to="/cart"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Cart
      </Link>

      <h1 className="font-display text-3xl md:text-4xl font-semibold mb-8">
        Checkout
      </h1>

      {/* Progress Steps */}
      <div className="flex items-center gap-4 mb-8">
        <div
          className={cn(
            "flex items-center gap-2",
            currentStep >= 1 ? "text-foreground" : "text-muted-foreground",
          )}
        >
          <div
            className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium",
              currentStep >= 1
                ? "bg-accent text-accent-foreground"
                : "bg-muted",
            )}
          >
            {currentStep > 1 ? <Check className="h-4 w-4" /> : "1"}
          </div>
          <span className="hidden sm:inline text-sm font-medium">
            Information
          </span>
        </div>
        <div className="flex-1 h-px bg-border" />
        <div
          className={cn(
            "flex items-center gap-2",
            currentStep >= 2 ? "text-foreground" : "text-muted-foreground",
          )}
        >
          <div
            className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium",
              currentStep >= 2
                ? "bg-accent text-accent-foreground"
                : "bg-muted",
            )}
          >
            2
          </div>
          <span className="hidden sm:inline text-sm font-medium">
            Review & Pay
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Form */}
        <div className="lg:col-span-2">
          {currentStep === 1 && (
            <div className="space-y-8 animate-fade-up">
              {/* Contact Information */}
              <div className="bg-card rounded-lg p-6 shadow-soft">
                <h2 className="font-display text-lg font-semibold mb-4">
                  Contact Information
                </h2>
                <div className="grid gap-4">
                  <div>
                    <label className="text-sm font-medium mb-1 block">
                      Full Name
                    </label>
                    <input
                      type="text"
                      className="input-styled"
                      placeholder="John Doe"
                      value={checkoutData.customer.name}
                      onChange={(e) =>
                        handleInputChange("name", e.target.value, "customer")
                      }
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium mb-1 block">
                        Email
                      </label>
                      <input
                        type="email"
                        className="input-styled"
                        placeholder="john@example.com"
                        value={checkoutData.customer.email}
                        onChange={(e) =>
                          handleInputChange("email", e.target.value, "customer")
                        }
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1 block">
                        Phone
                      </label>
                      <input
                        type="tel"
                        className="input-styled"
                        placeholder="+1 555 123 4567"
                        value={checkoutData.customer.phone}
                        onChange={(e) =>
                          handleInputChange("phone", e.target.value, "customer")
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Shipping Address */}
              <div className="bg-card rounded-lg p-6 shadow-soft">
                <h2 className="font-display text-lg font-semibold mb-4">
                  Shipping Address
                </h2>
                <div className="grid gap-4">
                  <div>
                    <label className="text-sm font-medium mb-1 block">
                      Street Address
                    </label>
                    <input
                      type="text"
                      className="input-styled"
                      placeholder="123 Main Street"
                      value={checkoutData.shippingAddress.street}
                      onChange={(e) =>
                        handleInputChange(
                          "street",
                          e.target.value,
                          "shippingAddress",
                        )
                      }
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium mb-1 block">
                        City
                      </label>
                      <input
                        type="text"
                        className="input-styled"
                        placeholder="New York"
                        value={checkoutData.shippingAddress.city}
                        onChange={(e) =>
                          handleInputChange(
                            "city",
                            e.target.value,
                            "shippingAddress",
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1 block">
                        State / Province
                      </label>
                      <input
                        type="text"
                        className="input-styled"
                        placeholder="NY"
                        value={checkoutData.shippingAddress.state}
                        onChange={(e) =>
                          handleInputChange(
                            "state",
                            e.target.value,
                            "shippingAddress",
                          )
                        }
                      />
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium mb-1 block">
                        ZIP / Postal Code
                      </label>
                      <input
                        type="text"
                        className="input-styled"
                        placeholder="10001"
                        value={checkoutData.shippingAddress.zipCode}
                        onChange={(e) =>
                          handleInputChange(
                            "zipCode",
                            e.target.value,
                            "shippingAddress",
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1 block">
                        Country
                      </label>
                      <input
                        type="text"
                        className="input-styled"
                        placeholder="United States"
                        value={checkoutData.shippingAddress.country}
                        onChange={(e) =>
                          handleInputChange(
                            "country",
                            e.target.value,
                            "shippingAddress",
                          )
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Billing Address */}
              <div className="bg-card rounded-lg p-6 shadow-soft">
                <div className="flex items-center gap-2 mb-4">
                  <Checkbox
                    id="sameAsShipping"
                    checked={checkoutData.sameAsShipping}
                    onCheckedChange={(checked) =>
                      updateCheckoutData({ sameAsShipping: !!checked })
                    }
                  />
                  <label
                    htmlFor="sameAsShipping"
                    className="text-sm font-medium cursor-pointer"
                  >
                    Billing address same as shipping
                  </label>
                </div>

                {!checkoutData.sameAsShipping && (
                  <div className="grid gap-4 animate-fade-up">
                    <div>
                      <label className="text-sm font-medium mb-1 block">
                        Street Address
                      </label>
                      <input
                        type="text"
                        className="input-styled"
                        placeholder="123 Main Street"
                        value={checkoutData.billingAddress.street}
                        onChange={(e) =>
                          handleInputChange(
                            "street",
                            e.target.value,
                            "billingAddress",
                          )
                        }
                      />
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium mb-1 block">
                          City
                        </label>
                        <input
                          type="text"
                          className="input-styled"
                          placeholder="New York"
                          value={checkoutData.billingAddress.city}
                          onChange={(e) =>
                            handleInputChange(
                              "city",
                              e.target.value,
                              "billingAddress",
                            )
                          }
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1 block">
                          State / Province
                        </label>
                        <input
                          type="text"
                          className="input-styled"
                          placeholder="NY"
                          value={checkoutData.billingAddress.state}
                          onChange={(e) =>
                            handleInputChange(
                              "state",
                              e.target.value,
                              "billingAddress",
                            )
                          }
                        />
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium mb-1 block">
                          ZIP / Postal Code
                        </label>
                        <input
                          type="text"
                          className="input-styled"
                          placeholder="10001"
                          value={checkoutData.billingAddress.zipCode}
                          onChange={(e) =>
                            handleInputChange(
                              "zipCode",
                              e.target.value,
                              "billingAddress",
                            )
                          }
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1 block">
                          Country
                        </label>
                        <input
                          type="text"
                          className="input-styled"
                          placeholder="United States"
                          value={checkoutData.billingAddress.country}
                          onChange={(e) =>
                            handleInputChange(
                              "country",
                              e.target.value,
                              "billingAddress",
                            )
                          }
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <Button
                className="w-full btn-accent"
                size="lg"
                disabled={!isStep1Valid()}
                onClick={() => setCurrentStep(2)}
              >
                Continue to Review
              </Button>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-8 animate-fade-up">
              {/* Order Review */}
              <div className="bg-card rounded-lg p-6 shadow-soft">
                <h2 className="font-display text-lg font-semibold mb-4">
                  Order Review
                </h2>
                <div className="space-y-4">
                  {items.map((item) => (
                    <div key={item.product.id} className="flex gap-4">
                      <div className="w-16 h-16 bg-muted rounded-md overflow-hidden flex-shrink-0">
                        <img
                          src={item.product.images[0]}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">{item.product.name}</p>
                        <p className="text-sm text-muted-foreground">
                          Qty: {item.quantity}
                        </p>
                      </div>
                      <p className="font-medium">
                        {formatPrice(item.product.price * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Shipping Info */}
              <div className="bg-card rounded-lg p-6 shadow-soft">
                <div className="flex justify-between items-start mb-4">
                  <h2 className="font-display text-lg font-semibold">
                    Shipping Information
                  </h2>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCurrentStep(1)}
                  >
                    Edit
                  </Button>
                </div>
                <div className="text-sm space-y-1">
                  <p className="font-medium">{checkoutData.customer.name}</p>
                  <p className="text-muted-foreground">
                    {checkoutData.customer.email}
                  </p>
                  <p className="text-muted-foreground">
                    {checkoutData.customer.phone}
                  </p>
                  <p className="text-muted-foreground mt-2">
                    {checkoutData.shippingAddress.street},{" "}
                    {checkoutData.shippingAddress.city},{" "}
                    {checkoutData.shippingAddress.state}{" "}
                    {checkoutData.shippingAddress.zipCode},{" "}
                    {checkoutData.shippingAddress.country}
                  </p>
                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-card rounded-lg p-6 shadow-soft">
                <h2 className="font-display text-lg font-semibold mb-4">
                  Payment Method
                </h2>
                <div className="space-y-3">
                  {paymentMethods.map((method) => {
                    const Icon = iconMap[method.icon];
                    return (
                      <label
                        key={method.id}
                        className={cn(
                          "flex items-center gap-4 p-4 border rounded-lg cursor-pointer transition-all",
                          method.enabled
                            ? checkoutData.paymentMethod === method.code
                              ? "border-accent bg-accent/5"
                              : "border-border hover:border-accent/50"
                            : "border-border/50 opacity-50 cursor-not-allowed",
                        )}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={method.code}
                          checked={checkoutData.paymentMethod === method.code}
                          onChange={(e) =>
                            updateCheckoutData({
                              paymentMethod: e.target.value,
                            })
                          }
                          disabled={!method.enabled}
                          className="sr-only"
                        />
                        <div
                          className={cn(
                            "w-5 h-5 rounded-full border-2 flex items-center justify-center",
                            checkoutData.paymentMethod === method.code
                              ? "border-accent"
                              : "border-muted-foreground/30",
                          )}
                        >
                          {checkoutData.paymentMethod === method.code && (
                            <div className="w-2.5 h-2.5 rounded-full bg-accent" />
                          )}
                        </div>
                        {Icon && (
                          <Icon className="h-5 w-5 text-muted-foreground" />
                        )}
                        <div className="flex-1">
                          <p className="font-medium">{method.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {method.description}
                          </p>
                        </div>
                        {method.comingSoon && (
                          <span className="text-xs bg-muted px-2 py-1 rounded">
                            Coming Soon
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-4">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => setCurrentStep(1)}
                >
                  Back
                </Button>
                <Button
                  className="flex-1 btn-accent"
                  size="lg"
                  disabled={!checkoutData.paymentMethod || isSubmitting}
                  onClick={handlePlaceOrder}
                >
                  {isSubmitting ? "Processing..." : "Place Order"}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Order Summary Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-card rounded-lg p-6 shadow-soft sticky top-28">
            <h2 className="font-display text-lg font-semibold mb-4">
              Order Summary
            </h2>
            <div className="space-y-3 text-sm">
              {items.map((item) => (
                <div key={item.product.id} className="flex justify-between">
                  <span className="text-muted-foreground">
                    {item.product.name} × {item.quantity}
                  </span>
                  <span>{formatPrice(item.product.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-border my-4" />
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span>{shipping === 0 ? "Free" : formatPrice(shipping)}</span>
              </div>
            </div>
            <div className="border-t border-border my-4" />
            <div className="flex justify-between text-lg font-medium">
              <span>Total</span>
              <span>{formatPrice(total)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
