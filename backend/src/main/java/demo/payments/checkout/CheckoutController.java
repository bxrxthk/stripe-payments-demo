package demo.payments.checkout;

import com.stripe.exception.StripeException;
import demo.payments.checkout.CheckoutService.CheckoutResponse;
import demo.payments.common.ApiException;
import demo.payments.payment.PaymentRepository;
import demo.payments.payment.PaymentView;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/checkout/payment-intents")
public class CheckoutController {

    private final CheckoutService checkoutService;
    private final PaymentRepository payments;

    public CheckoutController(CheckoutService checkoutService, PaymentRepository payments) {
        this.checkoutService = checkoutService;
        this.payments = payments;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CheckoutResponse create(@Valid @RequestBody CreateCheckoutRequest request) throws StripeException {
        return checkoutService.createPaymentIntent(request);
    }

    /**
     * Used by the receipt page. It reads our own record, which the webhook keeps up to date,
     * instead of trusting the browser: only the signed webhook proves the customer paid.
     */
    @GetMapping("/{paymentIntentId}")
    public PaymentView get(@PathVariable String paymentIntentId) {
        return payments.findByPaymentIntentId(paymentIntentId)
                .map(PaymentView::from)
                .orElseThrow(() -> ApiException.notFound("Payment"));
    }
}
