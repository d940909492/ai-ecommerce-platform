from decimal import ROUND_HALF_UP, Decimal

SHIPPING_FLAT = Decimal("5.99")
FREE_SHIPPING_OVER = Decimal("50.00")
TAX_RATE = Decimal("0.08")


def compute_totals(subtotal: Decimal) -> tuple[Decimal, Decimal, Decimal]:
    """Returns (shipping, tax, total). Simple placeholder rules, not real tax compliance."""
    shipping = Decimal("0.00") if subtotal >= FREE_SHIPPING_OVER else SHIPPING_FLAT
    tax = (subtotal * TAX_RATE).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return shipping, tax, subtotal + shipping + tax