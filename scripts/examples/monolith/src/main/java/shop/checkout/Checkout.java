package shop.checkout;

import shop.pricing.Pricing;

public record Checkout(Pricing pricing) {
    public long lineTotal(String sku, int quantity) {
        return pricing.totalCents(sku, quantity);
    }
}
