package demo.payments;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.stripe.Stripe;
import demo.payments.payment.LineItem;
import demo.payments.payment.Payment;
import demo.payments.payment.PaymentRepository;
import demo.payments.payment.PaymentStatus;
import demo.payments.stripe.StripeGateway;
import demo.payments.stripe.StripeGateway.CardDetails;
import demo.payments.webhook.ProcessedEventRepository;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest(properties = "stripe.webhook-secret=" + WebhookApiTest.SECRET)
@AutoConfigureMockMvc
class WebhookApiTest {

    static final String SECRET = "whsec_unit_test_secret";

    @Autowired
    MockMvc mvc;

    @Autowired
    PaymentRepository payments;

    @Autowired
    ProcessedEventRepository processedEvents;

    @MockitoBean
    StripeGateway stripe;

    Payment payment;

    @BeforeEach
    void setUp() throws Exception {
        payments.deleteAll();
        processedEvents.deleteAll();
        payment = Payment.pending("usd", List.of(new LineItem("desk-lamp", "Halo Desk Lamp", 8900, 1)), 0);
        payment.attachPaymentIntent("pi_test_abc");
        payment = payments.save(payment);
        when(stripe.findCardDetails(anyString())).thenReturn(new CardDetails("visa", "4242", "Test Buyer"));
    }

    @Test
    void succeededPaymentIntentMarksPaymentSucceeded() throws Exception {
        send(intentSucceeded("evt_1")).andExpect(status().isOk()).andExpect(jsonPath("$.duplicate").value(false));

        Payment updated = payments.findById(payment.getId()).orElseThrow();
        assertThat(updated.getStatus()).isEqualTo(PaymentStatus.SUCCEEDED);
        assertThat(updated.getCustomerEmail()).isEqualTo("buyer@example.com");
        assertThat(updated.getCustomerName()).isEqualTo("Test Buyer");
        assertThat(updated.getCardLast4()).isEqualTo("4242");
    }

    @Test
    void duplicateEventsAreProcessedOnce() throws Exception {
        String event = intentSucceeded("evt_dup");
        send(event).andExpect(status().isOk());
        send(event).andExpect(status().isOk()).andExpect(jsonPath("$.duplicate").value(true));

        verify(stripe, times(1)).findCardDetails("pi_test_abc");
    }

    @Test
    void rejectsInvalidSignature() throws Exception {
        String event = intentSucceeded("evt_bad");
        mvc.perform(post("/api/webhooks/stripe")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Stripe-Signature", StripeSignatures.sign(event, "whsec_wrong"))
                        .content(event))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("invalid_signature"));

        assertThat(payments.findById(payment.getId()).orElseThrow().getStatus()).isEqualTo(PaymentStatus.PENDING);
    }

    @Test
    void rejectsStaleTimestamps() throws Exception {
        String event = intentSucceeded("evt_old");
        long anHourAgo = Instant.now().minusSeconds(3600).getEpochSecond();
        mvc.perform(post("/api/webhooks/stripe")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Stripe-Signature", StripeSignatures.sign(event, SECRET, anHourAgo))
                        .content(event))
                .andExpect(status().isBadRequest());
    }

    @Test
    void chargeRefundedUpdatesRefundedAmount() throws Exception {
        send(intentSucceeded("evt_paid")).andExpect(status().isOk());
        send(chargeRefunded("evt_refund", 3000)).andExpect(status().isOk());

        Payment updated = payments.findById(payment.getId()).orElseThrow();
        assertThat(updated.getStatus()).isEqualTo(PaymentStatus.PARTIALLY_REFUNDED);
        assertThat(updated.getAmountRefunded()).isEqualTo(3000);

        send(chargeRefunded("evt_refund_all", 8900)).andExpect(status().isOk());
        assertThat(payments.findById(payment.getId()).orElseThrow().getStatus()).isEqualTo(PaymentStatus.REFUNDED);
    }

    @Test
    void declinedThenRetriedPaymentEndsSucceeded() throws Exception {
        send(event("evt_fail", "payment_intent.payment_failed", """
                {"id":"pi_test_abc","object":"payment_intent","status":"requires_payment_method",
                 "metadata":{"payment_id":"%s"},
                 "last_payment_error":{"type":"card_error","code":"card_declined","message":"Your card was declined."}}
                """.formatted(payment.getId()))).andExpect(status().isOk());
        Payment failed = payments.findById(payment.getId()).orElseThrow();
        assertThat(failed.getStatus()).isEqualTo(PaymentStatus.FAILED);
        assertThat(failed.getFailureMessage()).isEqualTo("Your card was declined.");

        send(intentSucceeded("evt_retry_ok")).andExpect(status().isOk());
        assertThat(payments.findById(payment.getId()).orElseThrow().getStatus()).isEqualTo(PaymentStatus.SUCCEEDED);
    }

    @Test
    void canceledPaymentIntentMarksPaymentCanceled() throws Exception {
        send(event("evt_cancel", "payment_intent.canceled", """
                {"id":"pi_test_abc","object":"payment_intent","status":"canceled"}
                """)).andExpect(status().isOk());

        assertThat(payments.findById(payment.getId()).orElseThrow().getStatus()).isEqualTo(PaymentStatus.CANCELED);
    }

    private ResultActions send(String payload) throws Exception {
        return mvc.perform(post("/api/webhooks/stripe")
                .contentType(MediaType.APPLICATION_JSON)
                .header("Stripe-Signature", StripeSignatures.sign(payload, SECRET))
                .content(payload));
    }

    private String intentSucceeded(String eventId) {
        return event(eventId, "payment_intent.succeeded", """
                {"id":"pi_test_abc","object":"payment_intent","status":"succeeded","amount":8900,
                 "amount_received":8900,"currency":"usd","receipt_email":"buyer@example.com",
                 "metadata":{"payment_id":"%s"}}
                """.formatted(payment.getId()));
    }

    private String chargeRefunded(String eventId, long amountRefunded) {
        return event(eventId, "charge.refunded", """
                {"id":"ch_test_abc","object":"charge","amount":8900,"amount_refunded":%d,
                 "payment_intent":"pi_test_abc","refunded":%s}
                """.formatted(amountRefunded, amountRefunded >= 8900));
    }

    private String event(String id, String type, String object) {
        return """
                {"id":"%s","object":"event","api_version":"%s","created":%d,"type":"%s",
                 "data":{"object":%s}}
                """.formatted(id, Stripe.API_VERSION, Instant.now().getEpochSecond(), type, object.strip());
    }
}
