package demo.payments.checkout;

import com.stripe.exception.StripeException;
import demo.payments.catalog.Product;
import demo.payments.catalog.ProductCatalog;
import demo.payments.common.ApiException;
import demo.payments.config.AppProperties;
import demo.payments.payment.LineItem;
import demo.payments.payment.Payment;
import demo.payments.payment.PaymentRepository;
import demo.payments.stripe.StripeGateway;
import demo.payments.stripe.StripeGateway.CheckoutSessionRequest;
import demo.payments.stripe.StripeGateway.CheckoutSessionResult;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CheckoutService {

    private final ProductCatalog catalog;
    private final PaymentRepository payments;
    private final StripeGateway stripe;
    private final AppProperties app;

    public CheckoutService(ProductCatalog catalog, PaymentRepository payments, StripeGateway stripe,
            AppProperties app) {
        this.catalog = catalog;
        this.payments = payments;
        this.stripe = stripe;
        this.app = app;
    }

    /** Rolls back the saved order if Stripe refuses the session, so no orphan records are left. */
    @Transactional(rollbackFor = Exception.class)
    public CheckoutSessionResponse createSession(CreateCheckoutRequest request) throws StripeException {
        List<LineItem> items = toLineItems(request.items());

        // Save the order first so the webhook always has a record to update.
        Payment payment = payments.save(Payment.pending(app.currency(), items));

        String base = app.frontendUrl();
        CheckoutSessionResult session = stripe.createCheckoutSession(new CheckoutSessionRequest(
                payment.getId(),
                app.currency(),
                items,
                request.customerEmail(),
                base + "/checkout/success?session_id={CHECKOUT_SESSION_ID}",
                base + "/checkout/cancel?payment_id=" + payment.getId()));

        payment.attachCheckoutSession(session.sessionId());
        payments.save(payment);
        return new CheckoutSessionResponse(payment.getId(), session.sessionId(), session.url());
    }

    /** Merges duplicate products and prices every line from the server-side catalog. */
    List<LineItem> toLineItems(List<CreateCheckoutRequest.Item> requested) {
        Map<String, Integer> quantities = new LinkedHashMap<>();
        for (CreateCheckoutRequest.Item item : requested) {
            quantities.merge(item.productId(), item.quantity(), Integer::sum);
        }
        return quantities.entrySet().stream().map(entry -> {
            Product product = catalog.find(entry.getKey())
                    .orElseThrow(() -> ApiException.badRequest("unknown_product",
                            "Unknown product: " + entry.getKey()));
            if (entry.getValue() > 10) {
                throw ApiException.badRequest("quantity_too_high", "At most 10 of each product per order");
            }
            return new LineItem(product.id(), product.name(), product.unitAmount(), entry.getValue());
        }).toList();
    }

    public record CheckoutSessionResponse(String paymentId, String sessionId, String url) {
    }
}
