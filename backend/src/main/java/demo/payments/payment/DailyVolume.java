package demo.payments.payment;

import java.time.LocalDate;

/** Gross volume and number of successful payments for one day (UTC). */
public record DailyVolume(LocalDate date, long grossVolume, long count) {
}
