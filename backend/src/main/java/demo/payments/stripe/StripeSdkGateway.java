package demo.payments.stripe;

import com.stripe.StripeClient;
import com.stripe.exception.StripeException;
import com.stripe.model.Charge;
import com.stripe.model.PaymentIntent;
import com.stripe.model.Refund;
import com.stripe.model.checkout.Session;
import com.stripe.net.RequestOptions;
import com.stripe.param.PaymentIntentRetrieveParams;
import com.stripe.param.RefundCreateParams;
import com.stripe.param.checkout.SessionCreateParams;
import demo.payments.payment.LineItem;
import java.time.Duration;
import java.time.Instant;

public class StripeSdkGateway implements StripeGateway {

    private static final Duration SESSION_LIFETIME = Duration.ofMinutes(30);

    private final StripeClient client;

    public StripeSdkGateway(StripeClient client) {
        this.client = client;
    }

    @Override
    public CheckoutSessionResult createCheckoutSession(CheckoutSessionRequest request) throws StripeException {
        SessionCreateParams.Builder params = SessionCreateParams.builder()
                .setMode(SessionCreateParams.Mode.PAYMENT)
                .setClientReferenceId(request.paymentId())
                .putMetadata("payment_id", request.paymentId())
                .setPaymentIntentData(SessionCreateParams.PaymentIntentData.builder()
                        .putMetadata("payment_id", request.paymentId())
                        .build())
                .setSuccessUrl(request.successUrl())
                .setCancelUrl(request.cancelUrl())
                .setExpiresAt(Instant.now().plus(SESSION_LIFETIME).getEpochSecond());

        if (request.customerEmail() != null && !request.customerEmail().isBlank()) {
            params.setCustomerEmail(request.customerEmail());
        }

        for (LineItem item : request.items()) {
            params.addLineItem(SessionCreateParams.LineItem.builder()
                    .setQuantity((long) item.getQuantity())
                    .setPriceData(SessionCreateParams.LineItem.PriceData.builder()
                            .setCurrency(request.currency())
                            .setUnitAmount(item.getUnitAmount())
                            .setProductData(SessionCreateParams.LineItem.PriceData.ProductData.builder()
                                    .setName(item.getName())
                                    .build())
                            .build())
                    .build());
        }

        // The payment id makes retries of the same request safe: Stripe returns the same session.
        RequestOptions options = RequestOptions.builder()
                .setIdempotencyKey("checkout-" + request.paymentId())
                .build();

        Session session = client.v1().checkout().sessions().create(params.build(), options);
        return new CheckoutSessionResult(session.getId(), session.getUrl());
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
        if (charge == null || charge.getPaymentMethodDetails() == null
                || charge.getPaymentMethodDetails().getCard() == null) {
            return CardDetails.NONE;
        }
        Charge.PaymentMethodDetails.Card card = charge.getPaymentMethodDetails().getCard();
        return new CardDetails(card.getBrand(), card.getLast4());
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
