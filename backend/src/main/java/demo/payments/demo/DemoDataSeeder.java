package demo.payments.demo;

import demo.payments.catalog.Product;
import demo.payments.catalog.ProductCatalog;
import demo.payments.config.AppProperties;
import demo.payments.payment.LineItem;
import demo.payments.payment.Payment;
import demo.payments.payment.PaymentRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Fills the dashboard with two weeks of sample payments when the "demo" profile is active,
 * so the UI can be explored before any real test payment is made.
 * Sample records use made-up ids (pi_demo_...) and are not in Stripe, so they cannot be refunded.
 */
@Component
@Profile("demo")
public class DemoDataSeeder implements ApplicationRunner {

    private static final String[][] CUSTOMERS = {
            {"Maya Chen", "maya.chen@example.com"}, {"Leo Martins", "leo.martins@example.com"},
            {"Ana Silva", "ana.silva@example.com"}, {"Sam Okafor", "sam.okafor@example.com"},
            {"Priya Nair", "priya.nair@example.com"}, {"Jonas Weber", "jonas.weber@example.com"},
            {"Elif Kaya", "elif.kaya@example.com"}, {"Noah Kim", "noah.kim@example.com"},
            {"Lucia Romero", "lucia.romero@example.com"}, {"Arjun Mehta", "arjun.mehta@example.com"},
            {"Chloe Dubois", "chloe.dubois@example.com"}, {"Omar Haddad", "omar.haddad@example.com"},
    };
    private static final String[][] CARDS = {
            {"visa", "4242"}, {"mastercard", "4444"}, {"amex", "8431"}, {"visa", "1881"}, {"mastercard", "5100"},
    };

    private final PaymentRepository payments;
    private final ProductCatalog catalog;
    private final AppProperties app;

    public DemoDataSeeder(PaymentRepository payments, ProductCatalog catalog, AppProperties app) {
        this.payments = payments;
        this.catalog = catalog;
        this.app = app;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (payments.count() > 0) {
            return;
        }
        Random random = new Random(7);
        List<Product> products = catalog.all();
        List<Payment> seeded = new ArrayList<>();
        Instant now = Instant.now();
        for (int day = 13; day >= 0; day--) {
            int perDay = 2 + random.nextInt(4) + (day < 5 ? 2 : 0);
            for (int n = 0; n < perDay; n++) {
                Instant at = now.minus(Duration.ofDays(day)).minus(Duration.ofMinutes(random.nextInt(600)));
                if (at.isAfter(now)) {
                    at = now.minus(Duration.ofMinutes(5 + n));
                }
                List<LineItem> items = new ArrayList<>();
                int lines = 1 + random.nextInt(2);
                for (int l = 0; l < lines; l++) {
                    Product p = products.get(random.nextInt(products.size()));
                    if (items.stream().noneMatch(i -> i.getProductId().equals(p.id()))) {
                        items.add(new LineItem(p.id(), p.name(), p.unitAmount(), 1 + random.nextInt(2)));
                    }
                }
                String[] who = CUSTOMERS[random.nextInt(CUSTOMERS.length)];
                String[] card = CARDS[random.nextInt(CARDS.length)];
                Payment payment = Payment.pending(app.currency(), items, app.taxRateBps());
                payment.attachPaymentIntent("pi_demo_" + payment.getId().substring(4));
                payment.setCustomer(who[1], who[0]);
                int roll = random.nextInt(100);
                if (roll < 8) {
                    payment.markFailed("Your card was declined.");
                    payment.setCard(card[0], card[1]);
                } else if (roll < 11) {
                    payment.markCanceled();
                } else {
                    payment.markSucceeded(null, null, null);
                    payment.setCard(card[0], card[1]);
                    if (roll < 15) {
                        payment.applyRefundedAmount(payment.getAmountTotal());
                    } else if (roll < 19) {
                        payment.applyRefundedAmount(payment.getAmountTotal() / 3);
                    }
                }
                payment.backdate(at);
                seeded.add(payment);
            }
        }
        payments.saveAll(seeded);
    }
}
