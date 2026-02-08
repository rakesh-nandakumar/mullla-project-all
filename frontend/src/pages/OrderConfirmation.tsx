import { Link, useParams } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function OrderConfirmation() {
  const { orderNumber } = useParams();

  return (
    <div className="container-custom py-16 md:py-24">
      <div className="max-w-lg mx-auto text-center animate-fade-up">
        <div className="w-20 h-20 mx-auto bg-status-approved/10 rounded-full flex items-center justify-center mb-6">
          <CheckCircle className="h-10 w-10 text-status-approved" />
        </div>

        <h1 className="font-display text-3xl md:text-4xl font-semibold mb-4">
          Order Confirmed!
        </h1>

        <p className="text-muted-foreground mb-2">
          Thank you for your order. We've received your order and will begin processing it shortly.
        </p>

        {orderNumber && (
          <p className="text-sm text-muted-foreground mb-8">
            Order Number: <span className="font-medium text-foreground">{orderNumber}</span>
          </p>
        )}

        <div className="bg-card rounded-lg p-6 shadow-soft text-left mb-8">
          <h2 className="font-display text-lg font-semibold mb-4">What's Next?</h2>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 bg-accent/10 text-accent rounded-full flex items-center justify-center flex-shrink-0 text-xs font-medium">1</span>
              <span>You'll receive an email confirmation shortly</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 bg-accent/10 text-accent rounded-full flex items-center justify-center flex-shrink-0 text-xs font-medium">2</span>
              <span>We'll prepare your order for shipment</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 bg-accent/10 text-accent rounded-full flex items-center justify-center flex-shrink-0 text-xs font-medium">3</span>
              <span>Pay with cash when your order arrives</span>
            </li>
          </ul>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild className="btn-accent">
            <Link to="/collection">Continue Shopping</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/">Back to Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
