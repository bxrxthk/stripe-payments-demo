package demo.payments.checkout;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

/** Only product ids and quantities are accepted from the browser; prices are looked up on the server. */
public record CreateCheckoutRequest(
        @NotEmpty @Size(max = 20) List<@Valid Item> items,
        @Email String customerEmail) {

    public record Item(@NotBlank String productId, @Min(1) @Max(10) int quantity) {
    }
}
