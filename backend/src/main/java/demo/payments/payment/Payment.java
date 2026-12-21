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
        @Index(name = "idx_payment_intent", columnList = "paymentIntentId", unique = true)
})
public class Payment {

    @Id
    private String id;

    private String paymentIntentId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentStatus status;

    /** Amounts are in the currency's smallest unit (cents for USD), as Stripe uses them. */
    private long subtotal;

    private long taxAmount;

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

    public static Payment pending(String currency, List<LineItem> items, int taxRateBps) {
        Payment p = new Payment();
        p.id = "pay_" + UUID.randomUUID().toString().replace("-", "").substring(0, 20);
        p.status = PaymentStatus.PENDING;
        p.currency = currency;
        p.lineItems = new ArrayList<>(items);
        p.subtotal = items.stream().mapToLong(LineItem::subtotal).sum();
        p.taxAmount = Math.round(p.subtotal * taxRateBps / 10_000.0);
        p.amountTotal = p.subtotal + p.taxAmount;
        p.createdAt = Instant.now();
        p.updatedAt = p.createdAt;
        return p;
    }

    public void attachPaymentIntent(String paymentIntentId) {
        this.paymentIntentId = paymentIntentId;
        touch();
    }

    public void markSucceeded(Long amountReceived, String email, String name) {
        if (status != PaymentStatus.PENDING && status != PaymentStatus.FAILED) {
            return; // already moved on (for example refunded); never step backwards
        }
        this.status = PaymentStatus.SUCCEEDED;
        if (amountReceived != null && amountReceived > 0) {
            this.amountTotal = amountReceived;
        }
        if (email != null) {
            this.customerEmail = email;
        }
        if (name != null) {
            this.customerName = name;
        }
        this.paidAt = Instant.now();
        this.failureMessage = null;
        touch();
    }

    /** A declined attempt. The customer can still retry on the same PaymentIntent. */
    public void markFailed(String message) {
        if (status == PaymentStatus.PENDING || status == PaymentStatus.FAILED) {
            this.status = PaymentStatus.FAILED;
            this.failureMessage = message;
            touch();
        }
    }

    public void markCanceled() {
        if (status == PaymentStatus.PENDING || status == PaymentStatus.FAILED) {
            this.status = PaymentStatus.CANCELED;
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

    public void setCustomer(String email, String name) {
        if (email != null && !email.isBlank()) {
            this.customerEmail = email;
        }
        if (name != null && !name.isBlank()) {
            this.customerName = name;
        }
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

    public long getSubtotal() {
        return subtotal;
    }

    public long getTaxAmount() {
        return taxAmount;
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
