package demo.payments.payment;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class LineItem {

    @Column(nullable = false)
    private String productId;

    @Column(nullable = false)
    private String name;

    private long unitAmount;

    private int quantity;

    protected LineItem() {
    }

    public LineItem(String productId, String name, long unitAmount, int quantity) {
        this.productId = productId;
        this.name = name;
        this.unitAmount = unitAmount;
        this.quantity = quantity;
    }

    public String getProductId() {
        return productId;
    }

    public String getName() {
        return name;
    }

    public long getUnitAmount() {
        return unitAmount;
    }

    public int getQuantity() {
        return quantity;
    }

    public long subtotal() {
        return unitAmount * quantity;
    }
}
