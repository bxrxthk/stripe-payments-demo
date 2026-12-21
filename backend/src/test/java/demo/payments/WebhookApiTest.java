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
        payment = Payment.pending("usd", List.of(new LineItem("desk-lamp", "Halo Desk Lamp", 8900, 1)));
        payment.attachCheckoutSession("cs_test_abc");
        payment = payments.save(payment);
        when(stripe.findCardDetails(anyString())).thenReturn(new CardDetails("visa", "4242"));
    }

    @Test
    void completedCheckoutMarksPaymentSucceeded() throws Exception {
        send(sessionCompleted("evt_1")).andExpect(status().isOk()).andExpect(jsonPath("$.duplicate").value(false));

        Payment updated = payments.findById(payment.getId()).orElseThrow();
        assertThat(updated.getStatus()).isEqualTo(PaymentStatus.SUCCEEDED);
        assertThat(updated.getPaymentIntentId()).isEqualTo("pi_test_abc");
        assertThat(updated.getCustomerEmail()).isEqualTo("buyer@example.com");
        assertThat(updated.getCardLast4()).isEqualTo("4242");
    }

    @Test
    void duplicateEventsAreProcessedOnce() throws Exception {
        String event = sessionCompleted("evt_dup");
        send(event).andExpect(status().isOk());
        send(event).andExpect(status().isOk()).andExpect(jsonPath("$.duplicate").value(true));

        verify(stripe, times(1)).findCardDetails("pi_test_abc");
    }

    @Test
    void rejectsInvalidSignature() throws Exception {
        String event = sessionCompleted("evt_bad");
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
        String event = sessionCompleted("evt_old");
        long anHourAgo = Instant.now().minusSeconds(3600).getEpochSecond();
        mvc.perform(post("/api/webhooks/stripe")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Stripe-Signature", StripeSignatures.sign(event, SECRET, anHourAgo))
                        .content(event))
                .andExpect(status().isBadRequest());
    }

    @Test
    void chargeRefundedUpdatesRefundedAmount() throws Exception {
        send(sessionCompleted("evt_paid")).andExpect(status().isOk());
        send(chargeRefunded("evt_refund", 3000)).andExpect(status().isOk());

        Payment updated = payments.findById(payment.getId()).orElseThrow();
        assertThat(updated.getStatus()).isEqualTo(PaymentStatus.PARTIALLY_REFUNDED);
        assertThat(updated.getAmountRefunded()).isEqualTo(3000);

        send(chargeRefunded("evt_refund_all", 8900)).andExpect(status().isOk());
        assertThat(payments.findById(payment.getId()).orElseThrow().getStatus()).isEqualTo(PaymentStatus.REFUNDED);
    }

    @Test
    void expiredSessionMarksPaymentExpired() throws Exception {
        send(event("evt_exp", "checkout.session.expired", """
                {"id":"cs_test_abc","object":"checkout.session","payment_status":"unpaid","status":"expired"}
                """)).andExpect(status().isOk());

        assertThat(payments.findById(payment.getId()).orElseThrow().getStatus()).isEqualTo(PaymentStatus.EXPIRED);
    }

    private ResultActions send(String payload) throws Exception {
        return mvc.perform(post("/api/webhooks/stripe")
                .contentType(MediaType.APPLICATION_JSON)
                .header("Stripe-Signature", StripeSignatures.sign(payload, SECRET))
                .content(payload));
    }

    private String sessionCompleted(String eventId) {
        return event(eventId, "checkout.session.completed", """
                {"id":"cs_test_abc","object":"checkout.session","payment_status":"paid","status":"complete",
                 "payment_intent":"pi_test_abc","amount_total":8900,"currency":"usd",
                 "client_reference_id":"%s",
                 "customer_details":{"email":"buyer@example.com","name":"Test Buyer"}}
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
