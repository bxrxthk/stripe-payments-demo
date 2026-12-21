package demo.payments.stripe;

import demo.payments.common.ApiException;
import org.springframework.http.HttpStatus;

/**
 * Used when STRIPE_SECRET_KEY is not set, so the app (and the demo dashboard)
 * still starts. Any call that needs Stripe returns a clear 503.
 */
public class UnconfiguredStripeGateway implements StripeGateway {

    private static ApiException notConfigured() {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "stripe_not_configured",
                "Stripe is not configured. Set STRIPE_SECRET_KEY to a test-mode key.");
    }

    @Override
    public CheckoutSessionResult createCheckoutSession(CheckoutSessionRequest request) {
        throw notConfigured();
    }

    @Override
    public RefundResult createRefund(String paymentIntentId, long amount, String reason, String idempotencyKey) {
        throw notConfigured();
    }

    @Override
    public CardDetails findCardDetails(String paymentIntentId) {
        return CardDetails.NONE;
    }
}
