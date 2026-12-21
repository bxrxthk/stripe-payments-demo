package demo.payments.webhook;

import com.stripe.exception.EventDataObjectDeserializationException;
import com.stripe.model.Charge;
import com.stripe.model.Event;
import com.stripe.model.EventDataObjectDeserializer;
import com.stripe.model.PaymentIntent;
import com.stripe.model.StripeObject;
import demo.payments.payment.Payment;
import demo.payments.payment.PaymentRepository;
import demo.payments.stripe.StripeGateway;
import demo.payments.stripe.StripeGateway.CardDetails;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Applies verified Stripe events to our payment records. */
@Service
public class StripeEventHandler {

    private static final Logger log = LoggerFactory.getLogger(StripeEventHandler.class);

    private final PaymentRepository payments;
    private final ProcessedEventRepository processedEvents;
    private final StripeGateway stripe;

    public StripeEventHandler(PaymentRepository payments, ProcessedEventRepository processedEvents,
            StripeGateway stripe) {
        this.payments = payments;
        this.processedEvents = processedEvents;
        this.stripe = stripe;
    }

    /** @return false when the event was a duplicate and was skipped */
    @Transactional
    public boolean handle(Event event) {
        if (processedEvents.existsById(event.getId())) {
            log.info("Skipping duplicate event {}", event.getId());
            return false;
        }

        switch (event.getType()) {
            case "payment_intent.succeeded" -> readObject(event, PaymentIntent.class).ifPresent(this::onSucceeded);
            case "payment_intent.payment_failed" ->
                    readObject(event, PaymentIntent.class).ifPresent(this::onPaymentFailed);
            case "payment_intent.canceled" ->
                    readObject(event, PaymentIntent.class).ifPresent(pi -> find(pi).ifPresent(Payment::markCanceled));
            case "charge.refunded" -> readObject(event, Charge.class).ifPresent(this::onChargeRefunded);
            default -> log.debug("Ignoring event type {}", event.getType());
        }

        processedEvents.save(new ProcessedEvent(event.getId(), event.getType()));
        return true;
    }

    private void onSucceeded(PaymentIntent intent) {
        find(intent).ifPresentOrElse(payment -> {
            payment.markSucceeded(intent.getAmountReceived(), intent.getReceiptEmail(), null);
            attachCard(payment);
        }, () -> log.warn("No payment found for PaymentIntent {}", intent.getId()));
    }

    private void onPaymentFailed(PaymentIntent intent) {
        String message = intent.getLastPaymentError() != null ? intent.getLastPaymentError().getMessage() : null;
        find(intent).ifPresent(p -> p.markFailed(message != null ? message : "The card was declined"));
    }

    private void onChargeRefunded(Charge charge) {
        payments.findByPaymentIntentId(charge.getPaymentIntent())
                .ifPresent(p -> p.applyRefundedAmount(charge.getAmountRefunded()));
    }

    private Optional<Payment> find(PaymentIntent intent) {
        Optional<Payment> byIntent = payments.findByPaymentIntentId(intent.getId());
        if (byIntent.isPresent() || intent.getMetadata() == null) {
            return byIntent;
        }
        String paymentId = intent.getMetadata().get("payment_id");
        return paymentId == null ? Optional.empty() : payments.findById(paymentId);
    }

    private void attachCard(Payment payment) {
        try {
            CardDetails card = stripe.findCardDetails(payment.getPaymentIntentId());
            if (card.last4() != null) {
                payment.setCard(card.brand(), card.last4());
            }
            payment.setCustomer(null, card.holderName());
        } catch (Exception e) {
            // Card details are nice to have; the payment itself is already recorded.
            log.warn("Could not load card details for {}: {}", payment.getPaymentIntentId(), e.getMessage());
        }
    }

    private static <T extends StripeObject> Optional<T> readObject(Event event, Class<T> type) {
        EventDataObjectDeserializer deserializer = event.getDataObjectDeserializer();
        StripeObject object = deserializer.getObject().orElse(null);
        if (object == null) {
            // Event was sent with a different API version than the SDK pins; fall back to a lenient read.
            try {
                object = deserializer.deserializeUnsafe();
            } catch (EventDataObjectDeserializationException e) {
                log.error("Could not read event {} ({})", event.getId(), e.getMessage());
                return Optional.empty();
            }
        }
        return type.isInstance(object) ? Optional.of(type.cast(object)) : Optional.empty();
    }
}
