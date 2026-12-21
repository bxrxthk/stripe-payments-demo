package demo.payments.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        @DefaultValue("http://localhost:5173") String frontendUrl,
        @DefaultValue("usd") String currency,
        /** Demo sales tax in basis points (800 = 8%). A real shop would use Stripe Tax. */
        @DefaultValue("800") int taxRateBps,
        @DefaultValue("http://localhost:5173") List<String> allowedOrigins) {
}
