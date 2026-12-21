package demo.payments.payment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "refunds")
public class Refund {

    @Id
    private String stripeRefundId;

    @Column(nullable = false)
    private String paymentId;

    private long amount;

    private String status;

    private String reason;

    private Instant createdAt;

    protected Refund() {
    }

    public Refund(String stripeRefundId, String paymentId, long amount, String status, String reason) {
        this.stripeRefundId = stripeRefundId;
        this.paymentId = paymentId;
        this.amount = amount;
        this.status = status;
        this.reason = reason;
        this.createdAt = Instant.now();
    }

    public String getStripeRefundId() {
        return stripeRefundId;
    }

    public String getPaymentId() {
        return paymentId;
    }

    public long getAmount() {
        return amount;
    }

    public String getStatus() {
        return status;
    }

    public String getReason() {
        return reason;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
