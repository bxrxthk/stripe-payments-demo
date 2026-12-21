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

import demo.payments.common.ApiException;
import demo.payments.payment.Payment;
import demo.payments.payment.PaymentRepository;
import demo.payments.payment.PaymentStatus;
import demo.payments.stripe.StripeGateway;
import demo.payments.stripe.StripeGateway.PaymentIntentRequest;
import demo.payments.stripe.StripeGateway.PaymentIntentResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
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
    void createsPaymentIntentWithServerSidePricesAndTax() throws Exception {
        when(stripe.createPaymentIntent(any()))
                .thenReturn(new PaymentIntentResult("pi_test_123", "pi_test_123_secret_abc"));

        mvc.perform(post("/api/checkout/payment-intents")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"items":[{"productId":"desk-lamp","quantity":1},
                                          {"productId":"ceramic-mug","quantity":2},
                                          {"productId":"desk-lamp","quantity":1}],
                                 "customerEmail":"buyer@example.com"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.clientSecret").value("pi_test_123_secret_abc"))
                .andExpect(jsonPath("$.payment.subtotal").value(21400))
                .andExpect(jsonPath("$.payment.taxAmount").value(1712))
                .andExpect(jsonPath("$.payment.amountTotal").value(23112));

        ArgumentCaptor<PaymentIntentRequest> captor = ArgumentCaptor.forClass(PaymentIntentRequest.class);
        verify(stripe).createPaymentIntent(captor.capture());
        assertThat(captor.getValue().amount()).isEqualTo(23112);
        assertThat(captor.getValue().receiptEmail()).isEqualTo("buyer@example.com");

        Payment saved = payments.findByPaymentIntentId("pi_test_123").orElseThrow();
        assertThat(saved.getStatus()).isEqualTo(PaymentStatus.PENDING);
        assertThat(saved.getLineItems()).hasSize(2);

        mvc.perform(get("/api/checkout/payment-intents/pi_test_123"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"));
    }

    @Test
    void rejectsUnknownProducts() throws Exception {
        mvc.perform(post("/api/checkout/payment-intents")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"productId\":\"gold-bar\",\"quantity\":1}]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("unknown_product"));
        verify(stripe, never()).createPaymentIntent(any());
    }

    @Test
    void rejectsInvalidQuantities() throws Exception {
        mvc.perform(post("/api/checkout/payment-intents")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"productId\":\"desk-lamp\",\"quantity\":0}]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("validation_failed"));
    }

    @Test
    void leavesNoOrderBehindWhenStripeRefuses() throws Exception {
        when(stripe.createPaymentIntent(any())).thenThrow(
                new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "stripe_not_configured", "not configured"));

        mvc.perform(post("/api/checkout/payment-intents")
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
