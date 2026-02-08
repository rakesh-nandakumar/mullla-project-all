import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="bg-primary text-primary-foreground mt-auto">
      <div className="container-custom py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link to="/" className="font-display text-xl font-semibold">
              Mulla Shop
            </Link>
            <p className="mt-4 text-sm text-primary-foreground/70">
              Curated essentials for modern living. Quality craftsmanship meets timeless design.
            </p>
          </div>

          {/* Shop */}
          <div>
            <h4 className="font-medium mb-4">Shop</h4>
            <ul className="space-y-2 text-sm text-primary-foreground/70">
              <li>
                <Link to="/collection" className="hover:text-primary-foreground transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/collection?category=clothing" className="hover:text-primary-foreground transition-colors">
                  Clothing
                </Link>
              </li>
              <li>
                <Link to="/collection?category=accessories" className="hover:text-primary-foreground transition-colors">
                  Accessories
                </Link>
              </li>
              <li>
                <Link to="/collection?category=home" className="hover:text-primary-foreground transition-colors">
                  Home
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="font-medium mb-4">Support</h4>
            <ul className="space-y-2 text-sm text-primary-foreground/70">
              <li>
                <span className="hover:text-primary-foreground transition-colors cursor-pointer">
                  Contact Us
                </span>
              </li>
              <li>
                <span className="hover:text-primary-foreground transition-colors cursor-pointer">
                  Shipping Info
                </span>
              </li>
              <li>
                <span className="hover:text-primary-foreground transition-colors cursor-pointer">
                  Returns
                </span>
              </li>
              <li>
                <span className="hover:text-primary-foreground transition-colors cursor-pointer">
                  FAQ
                </span>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-medium mb-4">Legal</h4>
            <ul className="space-y-2 text-sm text-primary-foreground/70">
              <li>
                <span className="hover:text-primary-foreground transition-colors cursor-pointer">
                  Privacy Policy
                </span>
              </li>
              <li>
                <span className="hover:text-primary-foreground transition-colors cursor-pointer">
                  Terms of Service
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-primary-foreground/10 text-center text-sm text-primary-foreground/50">
          © {new Date().getFullYear()} Mulla Shop. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
