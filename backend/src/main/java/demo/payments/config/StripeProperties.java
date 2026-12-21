package demo.payments.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Stripe credentials. Both values come from environment variables
 * (STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET) and are never committed.
 */
@ConfigurationProperties(prefix = "stripe")
public record StripeProperties(String secretKey, String webhookSecret) {

    public boolean isConfigured() {
        return secretKey != null && !secretKey.isBlank();
    }

    public boolean isTestKey() {
        return secretKey != null && (secretKey.startsWith("sk_test_") || secretKey.startsWith("rk_test_"));
    }
}
