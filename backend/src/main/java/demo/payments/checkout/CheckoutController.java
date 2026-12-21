package demo.payments.checkout;

import com.stripe.exception.StripeException;
import demo.payments.checkout.CheckoutService.CheckoutSessionResponse;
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
@RequestMapping("/api/checkout/sessions")
public class CheckoutController {

    private final CheckoutService checkoutService;
    private final PaymentRepository payments;

    public CheckoutController(CheckoutService checkoutService, PaymentRepository payments) {
        this.checkoutService = checkoutService;
        this.payments = payments;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CheckoutSessionResponse create(@Valid @RequestBody CreateCheckoutRequest request) throws StripeException {
        return checkoutService.createSession(request);
    }

    /**
     * Used by the success page. It reads our own record, which the webhook keeps up to date,
     * instead of trusting the redirect: a redirect alone does not prove the customer paid.
     */
    @GetMapping("/{sessionId}")
    public PaymentView get(@PathVariable String sessionId) {
        return payments.findByCheckoutSessionId(sessionId)
                .map(PaymentView::from)
                .orElseThrow(() -> ApiException.notFound("Checkout session"));
    }
}
