package shop.pricing;

import shop.pricing.internal.PriceTable;

public final class Pricing {
    public long totalCents(String sku, int quantity) {
        if (quantity < 1) throw new IllegalArgumentException("Invalid quantity");
        long subtotal = (long) PriceTable.unitCents(sku) * quantity;
        return quantity >= 10 ? subtotal - subtotal / 10 : subtotal;
    }
}
