package demo.payments.config;

import com.stripe.StripeClient;
import demo.payments.stripe.StripeGateway;
import demo.payments.stripe.StripeSdkGateway;
import demo.payments.stripe.UnconfiguredStripeGateway;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class StripeConfig {

    private static final Logger log = LoggerFactory.getLogger(StripeConfig.class);

    @Bean
    StripeGateway stripeGateway(StripeProperties properties) {
        if (!properties.isConfigured()) {
            log.warn("STRIPE_SECRET_KEY is not set: checkout and refunds are disabled until you add a test key");
            return new UnconfiguredStripeGateway();
        }
        if (!properties.isTestKey()) {
            // This project is a demo. Refuse to start with a live key so nobody charges a real card by accident.
            throw new IllegalStateException("STRIPE_SECRET_KEY must be a test-mode key (sk_test_... or rk_test_...)");
        }
        log.info("Stripe client configured in test mode");
        return new StripeSdkGateway(new StripeClient(properties.secretKey()));
    }
}
