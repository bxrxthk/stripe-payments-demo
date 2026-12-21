package demo.payments.demo;

import demo.payments.catalog.Product;
import demo.payments.catalog.ProductCatalog;
import demo.payments.payment.LineItem;
import demo.payments.payment.Payment;
import demo.payments.payment.PaymentRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Fills the dashboard with sample payments when the "demo" profile is active,
 * so the UI can be explored before any real test payment is made.
 * Sample records use made-up ids and are not in Stripe, so they cannot be refunded.
 */
@Component
@Profile("demo")
public class DemoDataSeeder implements ApplicationRunner {

    private final PaymentRepository payments;
    private final ProductCatalog catalog;

    public DemoDataSeeder(PaymentRepository payments, ProductCatalog catalog) {
        this.payments = payments;
        this.catalog = catalog;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (payments.count() > 0) {
            return;
        }
        Instant now = Instant.now();
        seed("desk-lamp", 1, "Maya Chen", "maya.chen@example.com", "visa", "4242", "ok", 0, now.minus(Duration.ofMinutes(12)));
        seed("notebook-set", 2, "Leo Martins", "leo.martins@example.com", "mastercard", "4444", "ok", 0, now.minus(Duration.ofMinutes(47)));
        seed("wireless-charger", 1, "Ana Silva", "ana.silva@example.com", "visa", "1881", "failed", 0, now.minus(Duration.ofHours(2)));
        seed("desk-mat", 1, "Sam Okafor", "sam.okafor@example.com", "amex", "8431", "ok", 4500, now.minus(Duration.ofHours(5)));
        seed("ceramic-mug", 3, "Priya Nair", "priya.nair@example.com", "visa", "4242", "ok", 1800, now.minus(Duration.ofHours(9)));
        seed("plant-pot", 1, null, null, null, null, "expired", 0, now.minus(Duration.ofHours(20)));
        seed("desk-lamp", 2, "Jonas Weber", "jonas.weber@example.com", "mastercard", "5100", "ok", 0, now.minus(Duration.ofDays(1)));
        seed("notebook-set", 1, "Elif Kaya", "elif.kaya@example.com", "visa", "0077", "ok", 0, now.minus(Duration.ofDays(2)));
    }

    private void seed(String productId, int qty, String name, String email, String brand, String last4,
            String outcome, long refunded, Instant at) {
        Product product = catalog.find(productId).orElseThrow();
        Payment p = Payment.pending("usd",
                List.of(new LineItem(product.id(), product.name(), product.unitAmount(), qty)));
        p.attachCheckoutSession("cs_test_demo_" + p.getId().substring(4));
        switch (outcome) {
            case "ok" -> {
                p.markSucceeded("pi_demo_" + p.getId().substring(4), null, email, name);
                p.setCard(brand, last4);
                p.applyRefundedAmount(refunded);
            }
            case "failed" -> p.markFailed("Your card was declined.");
            case "expired" -> p.markExpired();
            default -> { }
        }
        p.backdate(at);
        payments.save(p);
    }
}
