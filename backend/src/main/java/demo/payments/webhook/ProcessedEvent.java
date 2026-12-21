package demo.payments.webhook;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/** Stripe may deliver the same event more than once; we remember which ones we handled. */
@Entity
@Table(name = "processed_webhook_events")
public class ProcessedEvent {

    @Id
    private String eventId;

    private String type;

    private Instant processedAt;

    protected ProcessedEvent() {
    }

    public ProcessedEvent(String eventId, String type) {
        this.eventId = eventId;
        this.type = type;
        this.processedAt = Instant.now();
    }

    public String getEventId() {
        return eventId;
    }

    public String getType() {
        return type;
    }

    public Instant getProcessedAt() {
        return processedAt;
    }
}
