package demo.payments.stripe;

import com.stripe.exception.StripeException;
import demo.payments.payment.LineItem;
import java.util.List;

/**
 * The only place the app talks to Stripe. Keeping the SDK behind this interface
 * makes the services easy to unit test and the provider easy to swap.
 */
public interface StripeGateway {

    CheckoutSessionResult createCheckoutSession(CheckoutSessionRequest request) throws StripeException;

    RefundResult createRefund(String paymentIntentId, long amount, String reason, String idempotencyKey)
            throws StripeException;

    /** Card brand and last four digits of the charge behind a PaymentIntent, if any. */
    CardDetails findCardDetails(String paymentIntentId) throws StripeException;

    record CheckoutSessionRequest(
            String paymentId,
            String currency,
            List<LineItem> items,
            String customerEmail,
            String successUrl,
            String cancelUrl) {
    }

    record CheckoutSessionResult(String sessionId, String url) {
    }

    record RefundResult(String refundId, long amount, String status) {
    }

    record CardDetails(String brand, String last4) {
        public static final CardDetails NONE = new CardDetails(null, null);
    }
}
