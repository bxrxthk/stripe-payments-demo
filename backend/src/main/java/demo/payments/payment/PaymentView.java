package demo.payments.payment;

import java.time.Instant;
import java.util.List;

public record PaymentView(
        String id,
        PaymentStatus status,
        long subtotal,
        long taxAmount,
        long amountTotal,
        long amountRefunded,
        long refundableAmount,
        String currency,
        String customerEmail,
        String customerName,
        String cardBrand,
        String cardLast4,
        String failureMessage,
        String paymentIntentId,
        List<Item> items,
        Instant createdAt,
        Instant paidAt) {

    public record Item(String productId, String name, long unitAmount, int quantity) {
    }

    public static PaymentView from(Payment p) {
        return new PaymentView(
                p.getId(),
                p.getStatus(),
                p.getSubtotal(),
                p.getTaxAmount(),
                p.getAmountTotal(),
                p.getAmountRefunded(),
                p.refundableAmount(),
                p.getCurrency(),
                p.getCustomerEmail(),
                p.getCustomerName(),
                p.getCardBrand(),
                p.getCardLast4(),
                p.getFailureMessage(),
                p.getPaymentIntentId(),
                p.getLineItems().stream()
                        .map(i -> new Item(i.getProductId(), i.getName(), i.getUnitAmount(), i.getQuantity()))
                        .toList(),
                p.getCreatedAt(),
                p.getPaidAt());
    }
}
