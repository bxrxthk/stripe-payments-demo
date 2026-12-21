package demo.payments.common;

import com.stripe.exception.StripeException;
import java.net.URI;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Returns every error as an RFC 9457 problem document with a stable "code". */
@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    ProblemDetail handleApi(ApiException ex) {
        return problem(ex.status(), ex.code(), ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail handleValidation(MethodArgumentNotValidException ex) {
        String detail = ex.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(e -> e.getField() + " " + e.getDefaultMessage())
                .orElse("Invalid request");
        return problem(HttpStatus.BAD_REQUEST, "validation_failed", detail);
    }

    @ExceptionHandler(StripeException.class)
    ProblemDetail handleStripe(StripeException ex) {
        // Log Stripe's request id so the call can be found in the Stripe dashboard.
        log.warn("Stripe request failed: code={} requestId={} message={}",
                ex.getCode(), ex.getRequestId(), ex.getMessage());
        String message = ex.getStripeError() != null && ex.getStripeError().getMessage() != null
                ? ex.getStripeError().getMessage()
                : "The payment provider could not complete the request";
        return problem(HttpStatus.BAD_GATEWAY, "stripe_error", message);
    }

    private ProblemDetail problem(HttpStatus status, String code, String detail) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(status, detail);
        pd.setType(URI.create("about:blank"));
        pd.setProperty("code", code);
        return pd;
    }
}
