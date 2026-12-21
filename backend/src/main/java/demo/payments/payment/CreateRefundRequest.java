package demo.payments.payment;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;

/** amount is optional: leave it out to refund everything that is left. */
public record CreateRefundRequest(
        @Min(1) Long amount,
        @Pattern(regexp = "requested_by_customer|duplicate|fraudulent") String reason) {
}
