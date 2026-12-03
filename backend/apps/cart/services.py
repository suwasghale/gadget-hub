from django.shortcuts import get_object_or_404
from .models import Cart, CartItem
from apps.products.models import Product
from django.db import transaction

def get_or_create_cart(user):
    cart, _ = Cart.objects.get_or_create(user = user)
    return cart


def check_stock(product, quantity):
    """Raise ValueError when `quantity` of `product` cannot be sold."""
    if quantity < 1:
        raise ValueError("Quantity must be at least 1")
    if not product.is_available:
        raise ValueError(f"{product.name} is not available")
    if quantity > product.stock:
        raise ValueError(f"Only {product.stock} of {product.name} left in stock")


@transaction.atomic # NOTE:
def add_to_cart(user, product_id, quantity=1):
    cart = get_or_create_cart(user)
    product = get_object_or_404(Product, id=product_id)
    item = CartItem.objects.filter(cart=cart, product=product).first()
    new_quantity = quantity + (item.quantity if item else 0)
    check_stock(product, new_quantity)
    if item is None:
        item = CartItem(cart=cart, product=product)
    item.quantity = new_quantity
    item.save()
    return item


@transaction.atomic
def set_item_quantity(user, product_id, quantity):
    """Set the quantity of a product already in the cart (0 removes it)."""
    cart = get_or_create_cart(user)
    item = get_object_or_404(CartItem, cart=cart, product_id=product_id)
    if quantity <= 0:
        item.delete()
        return None
    check_stock(item.product, quantity)
    item.quantity = quantity
    item.save()
    return item


def remove_from_cart(user, product_id):
    cart = get_or_create_cart(user)
    CartItem.objects.filter(cart = cart, product_id = product_id).delete()

def clear_cart(user):
    cart = get_or_create_cart(user)
    cart.items.all().delete()
