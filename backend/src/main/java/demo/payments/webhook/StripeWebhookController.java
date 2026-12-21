package demo.payments.webhook;

import com.stripe.exception.SignatureVerificationException;
import com.stripe.model.Event;
import com.stripe.net.Webhook;
import demo.payments.config.StripeProperties;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/webhooks/stripe")
public class StripeWebhookController {

    private static final Logger log = LoggerFactory.getLogger(StripeWebhookController.class);

    private final StripeProperties properties;
    private final StripeEventHandler handler;

    public StripeWebhookController(StripeProperties properties, StripeEventHandler handler) {
        this.properties = properties;
        this.handler = handler;
    }

    /**
     * The body must be read as the raw string Stripe sent: the signature is computed
     * over those exact bytes, so parsing it to JSON first would break verification.
     */
    @PostMapping
    public ResponseEntity<Map<String, Object>> receive(@RequestBody String payload,
            @RequestHeader(name = "Stripe-Signature", required = false) String signature) {
        if (properties.webhookSecret() == null || properties.webhookSecret().isBlank()) {
            log.error("STRIPE_WEBHOOK_SECRET is not set; rejecting webhook");
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("error", "webhook_secret_not_configured"));
        }
        if (signature == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "missing_signature"));
        }

        Event event;
        try {
            event = Webhook.constructEvent(payload, signature, properties.webhookSecret());
        } catch (SignatureVerificationException e) {
            log.warn("Rejected webhook with an invalid signature");
            return ResponseEntity.badRequest().body(Map.of("error", "invalid_signature"));
        }

        boolean processed = handler.handle(event);
        log.info("Webhook {} {} ({})", event.getType(), event.getId(), processed ? "processed" : "duplicate");
        return ResponseEntity.ok(Map.of("received", true, "duplicate", !processed));
    }
}
