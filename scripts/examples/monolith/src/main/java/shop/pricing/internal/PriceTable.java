package shop.pricing.internal;

import java.util.Map;

public final class PriceTable {
    private static final Map<String, Integer> PRICES = Map.of("USB-C", 1_000);

    private PriceTable() {}

    public static int unitCents(String sku) {
        Integer price = PRICES.get(sku);
        if (price == null) throw new IllegalArgumentException("Unknown SKU");
        return price;
    }
}
