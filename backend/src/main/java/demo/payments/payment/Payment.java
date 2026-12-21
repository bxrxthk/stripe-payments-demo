package demo.payments.payment;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "payments", indexes = {
        @Index(name = "idx_payment_session", columnList = "checkoutSessionId", unique = true),
        @Index(name = "idx_payment_intent", columnList = "paymentIntentId")
})
public class Payment {

    @Id
    private String id;

    private String checkoutSessionId;

    private String paymentIntentId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentStatus status;

    /** Amounts are in the currency's smallest unit (cents for USD), as Stripe uses them. */
    private long amountTotal;

    private long amountRefunded;

    @Column(nullable = false, length = 3)
    private String currency;

    private String customerEmail;

    private String customerName;

    private String cardBrand;

    private String cardLast4;

    private String failureMessage;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "payment_line_items", joinColumns = @JoinColumn(name = "payment_id"))
    private List<LineItem> lineItems = new ArrayList<>();

    @Column(nullable = false)
    private Instant createdAt;

    private Instant updatedAt;

    private Instant paidAt;

    @Version
    private long version;

    protected Payment() {
    }

    public static Payment pending(String currency, List<LineItem> items) {
        Payment p = new Payment();
        p.id = "pay_" + UUID.randomUUID().toString().replace("-", "").substring(0, 20);
        p.status = PaymentStatus.PENDING;
        p.currency = currency;
        p.lineItems = new ArrayList<>(items);
        p.amountTotal = items.stream().mapToLong(LineItem::subtotal).sum();
        p.createdAt = Instant.now();
        p.updatedAt = p.createdAt;
        return p;
    }

    public void attachCheckoutSession(String sessionId) {
        this.checkoutSessionId = sessionId;
        touch();
    }

    public void markSucceeded(String paymentIntentId, Long amountTotal, String email, String name) {
        if (status != PaymentStatus.PENDING && status != PaymentStatus.FAILED) {
            return; // already moved on (for example refunded); never step backwards
        }
        this.status = PaymentStatus.SUCCEEDED;
        this.paymentIntentId = paymentIntentId;
        if (amountTotal != null) {
            this.amountTotal = amountTotal;
        }
        this.customerEmail = email;
        this.customerName = name;
        this.paidAt = Instant.now();
        this.failureMessage = null;
        touch();
    }

    public void markFailed(String message) {
        if (status == PaymentStatus.PENDING) {
            this.status = PaymentStatus.FAILED;
            this.failureMessage = message;
            touch();
        }
    }

    public void markExpired() {
        if (status == PaymentStatus.PENDING) {
            this.status = PaymentStatus.EXPIRED;
            touch();
        }
    }

    /** Stripe's charge is the source of truth for how much has been refunded. */
    public void applyRefundedAmount(long refunded) {
        if (refunded <= 0 || refunded < amountRefunded) {
            return;
        }
        this.amountRefunded = Math.min(refunded, amountTotal);
        this.status = amountRefunded >= amountTotal ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED;
        touch();
    }

    public void setCard(String brand, String last4) {
        this.cardBrand = brand;
        this.cardLast4 = last4;
        touch();
    }

    public long refundableAmount() {
        return status.isRefundable() ? amountTotal - amountRefunded : 0;
    }

    private void touch() {
        this.updatedAt = Instant.now();
    }

    public String getId() {
        return id;
    }

    public String getCheckoutSessionId() {
        return checkoutSessionId;
    }

    public String getPaymentIntentId() {
        return paymentIntentId;
    }

    public PaymentStatus getStatus() {
        return status;
    }

    public long getAmountTotal() {
        return amountTotal;
    }

    public long getAmountRefunded() {
        return amountRefunded;
    }

    public String getCurrency() {
        return currency;
    }

    public String getCustomerEmail() {
        return customerEmail;
    }

    public String getCustomerName() {
        return customerName;
    }

    public String getCardBrand() {
        return cardBrand;
    }

    public String getCardLast4() {
        return cardLast4;
    }

    public String getFailureMessage() {
        return failureMessage;
    }

    public List<LineItem> getLineItems() {
        return lineItems;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public Instant getPaidAt() {
        return paidAt;
    }

    /** Used only by the demo data seeder to back-date sample payments. */
    public void backdate(Instant createdAt) {
        this.createdAt = createdAt;
        this.updatedAt = createdAt;
        if (paidAt != null) {
            this.paidAt = createdAt.plusSeconds(40);
        }
    }
}
