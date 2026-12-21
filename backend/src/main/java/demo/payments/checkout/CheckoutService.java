package demo.payments.checkout;

import com.stripe.exception.StripeException;
import demo.payments.catalog.Product;
import demo.payments.catalog.ProductCatalog;
import demo.payments.common.ApiException;
import demo.payments.config.AppProperties;
import demo.payments.payment.LineItem;
import demo.payments.payment.Payment;
import demo.payments.payment.PaymentRepository;
import demo.payments.payment.PaymentView;
import demo.payments.stripe.StripeGateway;
import demo.payments.stripe.StripeGateway.PaymentIntentRequest;
import demo.payments.stripe.StripeGateway.PaymentIntentResult;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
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

    /**
     * Prices the bag on the server and opens a PaymentIntent for the total.
     * The browser gets only the client secret; card details go from the
     * Payment Element straight to Stripe and never reach this server.
     * Rolls back the saved order if Stripe refuses, so no orphan records are left.
     */
    @Transactional(rollbackFor = Exception.class)
    public CheckoutResponse createPaymentIntent(CreateCheckoutRequest request) throws StripeException {
        List<LineItem> items = toLineItems(request.items());
        Payment payment = payments.save(Payment.pending(app.currency(), items, app.taxRateBps()));

        String description = "Lumora order " + payment.getId() + ": " + items.stream()
                .map(i -> i.getQuantity() + " x " + i.getName())
                .collect(Collectors.joining(", "));

        PaymentIntentResult intent = stripe.createPaymentIntent(new PaymentIntentRequest(
                payment.getId(), payment.getAmountTotal(), app.currency(), request.customerEmail(), description));

        payment.attachPaymentIntent(intent.paymentIntentId());
        payment.setCustomer(request.customerEmail(), null);
        payments.save(payment);
        return new CheckoutResponse(intent.clientSecret(), app.taxRateBps(), PaymentView.from(payment));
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

    public record CheckoutResponse(String clientSecret, int taxRateBps, PaymentView payment) {
    }
}
