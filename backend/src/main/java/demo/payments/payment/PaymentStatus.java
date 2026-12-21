package demo.payments.payment;

public enum PaymentStatus {
    /** PaymentIntent created, the customer has not paid yet. */
    PENDING,
    SUCCEEDED,
    FAILED,
    /** The PaymentIntent was canceled before it was paid. */
    CANCELED,
    PARTIALLY_REFUNDED,
    REFUNDED;

    public boolean isRefundable() {
        return this == SUCCEEDED || this == PARTIALLY_REFUNDED;
    }
}
