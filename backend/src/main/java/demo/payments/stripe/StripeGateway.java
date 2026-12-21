package demo.payments.stripe;

import com.stripe.exception.StripeException;

/**
 * The only place the app talks to Stripe. Keeping the SDK behind this interface
 * makes the services easy to unit test and the provider easy to swap.
 */
public interface StripeGateway {

    PaymentIntentResult createPaymentIntent(PaymentIntentRequest request) throws StripeException;

    RefundResult createRefund(String paymentIntentId, long amount, String reason, String idempotencyKey)
            throws StripeException;

    /** Card brand, last four digits and cardholder name of the charge behind a PaymentIntent, if any. */
    CardDetails findCardDetails(String paymentIntentId) throws StripeException;

    record PaymentIntentRequest(String paymentId, long amount, String currency, String receiptEmail,
            String description) {
    }

    record PaymentIntentResult(String paymentIntentId, String clientSecret) {
    }

    record RefundResult(String refundId, long amount, String status) {
    }

    record CardDetails(String brand, String last4, String holderName) {
        public static final CardDetails NONE = new CardDetails(null, null, null);
    }
}
