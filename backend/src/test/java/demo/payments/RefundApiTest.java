package demo.payments;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import demo.payments.payment.LineItem;
import demo.payments.payment.Payment;
import demo.payments.payment.PaymentRepository;
import demo.payments.payment.RefundRepository;
import demo.payments.stripe.StripeGateway;
import demo.payments.stripe.StripeGateway.RefundResult;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class RefundApiTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    PaymentRepository payments;

    @Autowired
    RefundRepository refunds;

    @MockitoBean
    StripeGateway stripe;

    Payment paid;

    @BeforeEach
    void setUp() {
        refunds.deleteAll();
        payments.deleteAll();
        Payment p = Payment.pending("usd", List.of(new LineItem("desk-mat", "Felt Desk Mat", 4500, 2)), 0);
        p.attachPaymentIntent("pi_test_refund");
        p.markSucceeded(null, "buyer@example.com", "Test Buyer");
        paid = payments.save(p);
    }

    @Test
    void partialThenFullRefund() throws Exception {
        when(stripe.createRefund(eq("pi_test_refund"), eq(2000L), any(), anyString()))
                .thenReturn(new RefundResult("re_1", 2000, "succeeded"));
        when(stripe.createRefund(eq("pi_test_refund"), eq(7000L), any(), anyString()))
                .thenReturn(new RefundResult("re_2", 7000, "succeeded"));

        mvc.perform(post("/api/payments/{id}/refunds", paid.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Idempotency-Key", "abc")
                        .content("{\"amount\":2000,\"reason\":\"requested_by_customer\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PARTIALLY_REFUNDED"))
                .andExpect(jsonPath("$.refundableAmount").value(7000));

        verify(stripe).createRefund("pi_test_refund", 2000L, "requested_by_customer",
                "refund-" + paid.getId() + "-abc");

        // No amount means "refund whatever is left".
        mvc.perform(post("/api/payments/{id}/refunds", paid.getId()).contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REFUNDED"))
                .andExpect(jsonPath("$.amountRefunded").value(9000));

        mvc.perform(get("/api/payments/{id}/refunds", paid.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void cannotRefundMoreThanWasPaid() throws Exception {
        mvc.perform(post("/api/payments/{id}/refunds", paid.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"amount\":9001}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("amount_too_high"));
        verify(stripe, never()).createRefund(anyString(), anyLong(), any(), anyString());
    }

    @Test
    void cannotRefundUnpaidPayment() throws Exception {
        Payment pending = Payment.pending("usd", List.of(new LineItem("plant-pot", "Terra Planter", 2900, 1)), 0);
        pending = payments.save(pending);

        mvc.perform(post("/api/payments/{id}/refunds", pending.getId())
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("not_refundable"));
    }

    @Test
    void summaryAddsUpVolumes() throws Exception {
        mvc.perform(get("/api/payments/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.grossVolume").value(9000))
                .andExpect(jsonPath("$.succeededCount").value(1));
        mvc.perform(get("/api/payments/timeseries?days=7"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(7))
                .andExpect(jsonPath("$[6].grossVolume").value(9000));
        assertThat(payments.count()).isEqualTo(1);
    }
}
