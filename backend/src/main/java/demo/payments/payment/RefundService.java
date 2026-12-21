package demo.payments.payment;

import com.stripe.exception.StripeException;
import demo.payments.common.ApiException;
import demo.payments.stripe.StripeGateway;
import demo.payments.stripe.StripeGateway.RefundResult;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RefundService {

    private final PaymentRepository payments;
    private final RefundRepository refunds;
    private final StripeGateway stripe;

    public RefundService(PaymentRepository payments, RefundRepository refunds, StripeGateway stripe) {
        this.payments = payments;
        this.refunds = refunds;
        this.stripe = stripe;
    }

    @Transactional
    public PaymentView refund(String paymentId, CreateRefundRequest request, String idempotencyKey)
            throws StripeException {
        Payment payment = payments.findById(paymentId).orElseThrow(() -> ApiException.notFound("Payment"));

        if (!payment.getStatus().isRefundable()) {
            throw ApiException.conflict("not_refundable",
                    "Only succeeded payments can be refunded (this one is " + payment.getStatus() + ")");
        }
        long remaining = payment.refundableAmount();
        long amount = request.amount() == null ? remaining : request.amount();
        if (amount > remaining) {
            throw ApiException.badRequest("amount_too_high",
                    "You can refund at most " + remaining + " (smallest currency unit)");
        }

        // The key lets the browser retry a timed-out request without refunding twice.
        String key = idempotencyKey != null && !idempotencyKey.isBlank()
                ? "refund-" + paymentId + "-" + idempotencyKey
                : "refund-" + paymentId + "-" + UUID.randomUUID();

        RefundResult result = stripe.createRefund(payment.getPaymentIntentId(), amount, request.reason(), key);
        if (!refunds.existsById(result.refundId())) {
            refunds.save(new Refund(result.refundId(), paymentId, result.amount(), result.status(), request.reason()));
        }

        // Update right away for a responsive dashboard; the charge.refunded webhook confirms it.
        if (!"failed".equals(result.status()) && !"canceled".equals(result.status())) {
            payment.applyRefundedAmount(refunds.findAllByPaymentIdOrderByCreatedAtDesc(paymentId).stream()
                    .filter(r -> !"failed".equals(r.getStatus()) && !"canceled".equals(r.getStatus()))
                    .mapToLong(Refund::getAmount)
                    .sum());
        }
        return PaymentView.from(payments.save(payment));
    }
}
