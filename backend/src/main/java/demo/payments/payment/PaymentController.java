package demo.payments.payment;

import com.stripe.exception.StripeException;
import demo.payments.common.ApiException;
import demo.payments.config.AppProperties;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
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

    /** Successful volume per day for the dashboard chart, oldest first, with empty days filled in. */
    @GetMapping("/timeseries")
    public List<DailyVolume> timeseries(@RequestParam(defaultValue = "14") int days) {
        int span = Math.max(1, Math.min(days, 90));
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate first = today.minusDays(span - 1L);
        Map<LocalDate, long[]> byDay = new TreeMap<>();
        for (LocalDate d = first; !d.isAfter(today); d = d.plusDays(1)) {
            byDay.put(d, new long[2]);
        }
        for (Payment p : payments.findAll()) {
            if (p.getPaidAt() == null || p.getStatus() == PaymentStatus.PENDING) {
                continue;
            }
            long[] bucket = byDay.get(LocalDate.ofInstant(p.getPaidAt(), ZoneOffset.UTC));
            if (bucket != null) {
                bucket[0] += p.getAmountTotal();
                bucket[1]++;
            }
        }
        List<DailyVolume> result = new ArrayList<>();
        byDay.forEach((date, v) -> result.add(new DailyVolume(date, v[0], v[1])));
        return result;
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
