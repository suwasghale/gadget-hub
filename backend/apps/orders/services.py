from django.db import transaction
from apps.orders.models import Order, OrderItem
from apps.cart.models import CartItem
from apps.cart.services import get_or_create_cart, check_stock
from apps.products.models import Product

SHIPPING_FIELDS = (
    "shipping_name",
    "shipping_phone",
    "shipping_address",
    "shipping_city",
    "payment_method",
    "note",
)


@transaction.atomic
def create_order_from_cart(user, shipping=None):
    """
    Turn the user's cart into an order.

    Product rows are locked while stock is checked and reduced, so two
    customers cannot buy the last unit at the same time.
    """
    cart = get_or_create_cart(user)
    cart_items = list(CartItem.objects.filter(cart = cart).select_related("product"))
    if not cart_items:
        raise ValueError("Cart is empty")

    products = {
        p.id: p
        for p in Product.objects.select_for_update().filter(id__in=[i.product_id for i in cart_items])
    }
    for item in cart_items:
        check_stock(products[item.product_id], item.quantity)

    details = {k: v for k, v in (shipping or {}).items() if k in SHIPPING_FIELDS}
    order = Order.objects.create(user = user, status = 'pending', **details)
    total = 0

    for item in cart_items:
        product = products[item.product_id]
        unit_price = product.final_price
        total += unit_price * item.quantity
        OrderItem.objects.create(
            order = order,
            product = product,
            quantity = item.quantity,
            price = unit_price
        )
        product.stock -= item.quantity
        product.save(update_fields=["stock", "updated_at"])

    order.total_price = total
    order.save()

    # clear the cart after creating the order
    cart.items.all().delete()

    return order


@transaction.atomic
def cancel_order(order):
    """Cancel a pending order and put its items back into stock."""
    if order.status != "pending":
        raise ValueError("Only pending orders can be cancelled")
    for item in order.items.select_related("product"):
        product = Product.objects.select_for_update().get(pk=item.product_id)
        product.stock += item.quantity
        product.save(update_fields=["stock", "updated_at"])
    order.status = "cancelled"
    order.save(update_fields=["status"])
    return order
