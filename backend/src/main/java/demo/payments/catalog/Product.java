package demo.payments.catalog;

public record Product(
        String id,
        String name,
        String tagline,
        String description,
        long unitAmount,
        String currency,
        String accent) {
}
