package demo.payments.payment;

public enum PaymentStatus {
    /** Checkout Session created, customer has not paid yet. */
    PENDING,
    SUCCEEDED,
    FAILED,
    /** Customer left the Checkout page and the session timed out. */
    EXPIRED,
    PARTIALLY_REFUNDED,
    REFUNDED;

    public boolean isRefundable() {
        return this == SUCCEEDED || this == PARTIALLY_REFUNDED;
    }
}
