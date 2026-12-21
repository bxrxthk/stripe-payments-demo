package demo.payments.payment;

import com.stripe.exception.StripeException;
import demo.payments.common.ApiException;
import demo.payments.config.AppProperties;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentRepository payments;
    private final RefundRepository refunds;
    private final RefundService refundService;
    private final AppProperties app;

    public PaymentController(PaymentRepository payments, RefundRepository refunds, RefundService refundService,
            AppProperties app) {
        this.payments = payments;
        this.refunds = refunds;
        this.refundService = refundService;
        this.app = app;
    }

    @GetMapping
    public List<PaymentView> list(@RequestParam(required = false) PaymentStatus status) {
        List<Payment> result = status == null
                ? payments.findAllByOrderByCreatedAtDesc()
                : payments.findAllByStatusOrderByCreatedAtDesc(status);
        return result.stream().map(PaymentView::from).toList();
    }

    @GetMapping("/summary")
    public PaymentSummary summary() {
        return PaymentSummary.of(payments.findAll(), app.currency());
    }

    @GetMapping("/{id}")
    public PaymentView get(@PathVariable String id) {
        return payments.findById(id).map(PaymentView::from).orElseThrow(() -> ApiException.notFound("Payment"));
    }

    @GetMapping("/{id}/refunds")
    public List<Refund> refunds(@PathVariable String id) {
        return refunds.findAllByPaymentIdOrderByCreatedAtDesc(id);
    }

    @PostMapping("/{id}/refunds")
    public PaymentView refund(@PathVariable String id,
            @Valid @RequestBody(required = false) CreateRefundRequest request,
            @RequestHeader(name = "Idempotency-Key", required = false) String idempotencyKey) throws StripeException {
        return refundService.refund(id, request == null ? new CreateRefundRequest(null, null) : request,
                idempotencyKey);
    }
}
