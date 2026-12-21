package demo.payments.catalog;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Component;

/**
 * Server-side catalog. Prices always come from here, never from the browser,
 * so a customer cannot change what they pay by editing a request.
 */
@Component
public class ProductCatalog {

    private final Map<String, Product> products = new LinkedHashMap<>();

    public ProductCatalog() {
        add(new Product("desk-lamp", "Halo Desk Lamp", "Warm, dimmable light",
                "Aluminium arm, three colour temperatures and a touch dimmer.", 8900, "usd", "amber"));
        add(new Product("notebook-set", "Grid Notebook Set", "Three A5 notebooks",
                "Dot-grid pages, lay-flat binding and recycled covers.", 2400, "usd", "sage"));
        add(new Product("wireless-charger", "Pebble Charger", "15W wireless pad",
                "Fast wireless charging in a soft-touch stone finish.", 3900, "usd", "slate"));
        add(new Product("ceramic-mug", "Studio Mug", "Hand-glazed, 350 ml",
                "Stoneware mug with a matte glaze. Dishwasher safe.", 1800, "usd", "clay"));
        add(new Product("desk-mat", "Felt Desk Mat", "Merino wool, 80 x 30 cm",
                "Soft felt surface that keeps your desk quiet and warm.", 4500, "usd", "ocean"));
        add(new Product("plant-pot", "Terra Planter", "Self-watering pot",
                "A small planter with a hidden water reservoir.", 2900, "usd", "moss"));
    }

    private void add(Product product) {
        products.put(product.id(), product);
    }

    public List<Product> all() {
        return List.copyOf(products.values());
    }

    public Optional<Product> find(String id) {
        return Optional.ofNullable(products.get(id));
    }
}
