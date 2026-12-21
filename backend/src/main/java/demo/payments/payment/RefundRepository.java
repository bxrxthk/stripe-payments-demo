package demo.payments.payment;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RefundRepository extends JpaRepository<Refund, String> {

    List<Refund> findAllByPaymentIdOrderByCreatedAtDesc(String paymentId);
}
