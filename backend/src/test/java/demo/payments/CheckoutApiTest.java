package demo.payments;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import demo.payments.payment.Payment;
import demo.payments.payment.PaymentRepository;
import demo.payments.payment.PaymentStatus;
import demo.payments.stripe.StripeGateway;
import demo.payments.stripe.StripeGateway.CheckoutSessionRequest;
import demo.payments.stripe.StripeGateway.CheckoutSessionResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class CheckoutApiTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    PaymentRepository payments;

    @MockitoBean
    StripeGateway stripe;

    @BeforeEach
    void clean() {
        payments.deleteAll();
    }

    @Test
    void createsCheckoutSessionWithServerSidePrices() throws Exception {
        when(stripe.createCheckoutSession(any()))
                .thenReturn(new CheckoutSessionResult("cs_test_123", "https://checkout.stripe.com/c/pay/cs_test_123"));

        mvc.perform(post("/api/checkout/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"items":[{"productId":"desk-lamp","quantity":1},
                                          {"productId":"ceramic-mug","quantity":2},
                                          {"productId":"desk-lamp","quantity":1}]}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sessionId").value("cs_test_123"))
                .andExpect(jsonPath("$.url").value("https://checkout.stripe.com/c/pay/cs_test_123"));

        ArgumentCaptor<CheckoutSessionRequest> captor = ArgumentCaptor.forClass(CheckoutSessionRequest.class);
        verify(stripe).createCheckoutSession(captor.capture());
        CheckoutSessionRequest sent = captor.getValue();
        assertThat(sent.items()).hasSize(2);
        assertThat(sent.items().get(0).getQuantity()).isEqualTo(2);
        assertThat(sent.successUrl()).contains("{CHECKOUT_SESSION_ID}");

        Payment saved = payments.findByCheckoutSessionId("cs_test_123").orElseThrow();
        assertThat(saved.getStatus()).isEqualTo(PaymentStatus.PENDING);
        assertThat(saved.getAmountTotal()).isEqualTo(2 * 8900 + 2 * 1800);

        mvc.perform(get("/api/checkout/sessions/cs_test_123"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.amountTotal").value(21400));
    }

    @Test
    void rejectsUnknownProducts() throws Exception {
        mvc.perform(post("/api/checkout/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"productId\":\"gold-bar\",\"quantity\":1}]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("unknown_product"));
        verify(stripe, never()).createCheckoutSession(any());
    }

    @Test
    void rejectsInvalidQuantities() throws Exception {
        mvc.perform(post("/api/checkout/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"productId\":\"desk-lamp\",\"quantity\":0}]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("validation_failed"));
    }

    @Test
    void leavesNoOrderBehindWhenStripeRefusesTheSession() throws Exception {
        when(stripe.createCheckoutSession(any())).thenThrow(new demo.payments.common.ApiException(
                org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE, "stripe_not_configured", "not configured"));

        mvc.perform(post("/api/checkout/sessions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"productId\":\"desk-lamp\",\"quantity\":1}]}"))
                .andExpect(status().isServiceUnavailable());
        assertThat(payments.count()).isZero();
    }

    @Test
    void listsProducts() throws Exception {
        mvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(6))
                .andExpect(jsonPath("$[0].unitAmount").value(8900));
    }
}
