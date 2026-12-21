package demo.payments.payment;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRepository extends JpaRepository<Payment, String> {

    Optional<Payment> findByPaymentIntentId(String paymentIntentId);

    List<Payment> findAllByOrderByCreatedAtDesc();

    List<Payment> findAllByStatusOrderByCreatedAtDesc(PaymentStatus status);
}
