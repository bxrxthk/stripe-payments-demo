package demo.payments.payment;

import java.util.List;

public record PaymentSummary(
        String currency,
        long grossVolume,
        long refundedVolume,
        long netVolume,
        long succeededCount,
        long refundedCount,
        long failedCount,
        long pendingCount,
        double successRate) {

    public static PaymentSummary of(List<Payment> all, String currency) {
        long gross = 0;
        long refunded = 0;
        long succeeded = 0;
        long refundedCount = 0;
        long failed = 0;
        long pending = 0;
        for (Payment p : all) {
            switch (p.getStatus()) {
                case SUCCEEDED, PARTIALLY_REFUNDED, REFUNDED -> {
                    succeeded++;
                    gross += p.getAmountTotal();
                    refunded += p.getAmountRefunded();
                    if (p.getAmountRefunded() > 0) {
                        refundedCount++;
                    }
                }
                case FAILED, CANCELED -> failed++;
                case PENDING -> pending++;
            }
        }
        long finished = succeeded + failed;
        double rate = finished == 0 ? 0 : (double) succeeded / finished;
        return new PaymentSummary(currency, gross, refunded, gross - refunded,
                succeeded, refundedCount, failed, pending, rate);
    }
}
