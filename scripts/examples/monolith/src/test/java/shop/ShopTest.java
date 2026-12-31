package shop;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;
import shop.checkout.Checkout;
import shop.pricing.Pricing;

import static org.junit.jupiter.api.Assertions.*;

class ShopTest {
    private final Checkout checkout = new Checkout(new Pricing());

    @Test
    void volumeDiscountStartsAtTen() {
        assertEquals(9_000, checkout.lineTotal("USB-C", 9));
        assertEquals(9_000, checkout.lineTotal("USB-C", 10));
        assertEquals(9_900, checkout.lineTotal("USB-C", 11));
    }

    @Test
    void rejectsInvalidInput() {
        assertThrows(IllegalArgumentException.class, () -> checkout.lineTotal("USB-C", 0));
        assertThrows(IllegalArgumentException.class, () -> checkout.lineTotal("UNKNOWN", 1));
    }

    @Test
    void moduleBoundaries() {
        ApplicationModules.of("shop").verify();
    }
}
