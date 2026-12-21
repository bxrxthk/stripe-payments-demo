package demo.payments.stripe;

import com.stripe.StripeClient;
import com.stripe.exception.StripeException;
import com.stripe.model.Charge;
import com.stripe.model.PaymentIntent;
import com.stripe.model.Refund;
import com.stripe.net.RequestOptions;
import com.stripe.param.PaymentIntentCreateParams;
import com.stripe.param.PaymentIntentRetrieveParams;
import com.stripe.param.RefundCreateParams;

public class StripeSdkGateway implements StripeGateway {

    private final StripeClient client;

    public StripeSdkGateway(StripeClient client) {
        this.client = client;
    }

    @Override
    public PaymentIntentResult createPaymentIntent(PaymentIntentRequest request) throws StripeException {
        PaymentIntentCreateParams.Builder params = PaymentIntentCreateParams.builder()
                .setAmount(request.amount())
                .setCurrency(request.currency())
                .setDescription(request.description())
                // Lets the Payment Element show every method enabled in the Stripe dashboard.
                .setAutomaticPaymentMethods(PaymentIntentCreateParams.AutomaticPaymentMethods.builder()
                        .setEnabled(true)
                        .build())
                .putMetadata("payment_id", request.paymentId());
        if (request.receiptEmail() != null && !request.receiptEmail().isBlank()) {
            params.setReceiptEmail(request.receiptEmail());
        }

        // Our payment id makes a retried request safe: Stripe returns the same PaymentIntent.
        RequestOptions options = RequestOptions.builder()
                .setIdempotencyKey("pi-" + request.paymentId())
                .build();

        PaymentIntent intent = client.v1().paymentIntents().create(params.build(), options);
        return new PaymentIntentResult(intent.getId(), intent.getClientSecret());
    }

    @Override
    public RefundResult createRefund(String paymentIntentId, long amount, String reason, String idempotencyKey)
            throws StripeException {
        RefundCreateParams.Builder params = RefundCreateParams.builder()
                .setPaymentIntent(paymentIntentId)
                .setAmount(amount);
        RefundCreateParams.Reason stripeReason = toStripeReason(reason);
        if (stripeReason != null) {
            params.setReason(stripeReason);
        }
        RequestOptions options = RequestOptions.builder().setIdempotencyKey(idempotencyKey).build();
        Refund refund = client.v1().refunds().create(params.build(), options);
        return new RefundResult(refund.getId(), refund.getAmount(), refund.getStatus());
    }

    @Override
    public CardDetails findCardDetails(String paymentIntentId) throws StripeException {
        PaymentIntent intent = client.v1().paymentIntents().retrieve(paymentIntentId,
                PaymentIntentRetrieveParams.builder().addExpand("latest_charge").build());
        Charge charge = intent.getLatestChargeObject();
        if (charge == null) {
            return CardDetails.NONE;
        }
        String name = charge.getBillingDetails() != null ? charge.getBillingDetails().getName() : null;
        Charge.PaymentMethodDetails details = charge.getPaymentMethodDetails();
        if (details == null || details.getCard() == null) {
            return new CardDetails(null, null, name);
        }
        return new CardDetails(details.getCard().getBrand(), details.getCard().getLast4(), name);
    }

    private static RefundCreateParams.Reason toStripeReason(String reason) {
        if (reason == null) {
            return null;
        }
        return switch (reason) {
            case "duplicate" -> RefundCreateParams.Reason.DUPLICATE;
            case "fraudulent" -> RefundCreateParams.Reason.FRAUDULENT;
            case "requested_by_customer" -> RefundCreateParams.Reason.REQUESTED_BY_CUSTOMER;
            default -> null;
        };
    }
}
