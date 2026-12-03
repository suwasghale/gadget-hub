"""
End-to-end API tests for the storefront flow:
cart -> checkout -> order history -> cancel, plus wishlist and admin views.

Run with:  python manage.py test apps.orders
"""
from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.orders.models import Order
from apps.products.models import Category, Product

User = get_user_model()

CHECKOUT = {
    "shipping_name": "Suwas Ghale",
    "shipping_phone": "9812345678",
    "shipping_address": "Baneshwor, Ward 10",
    "shipping_city": "Kathmandu",
    "payment_method": "cod",
}


class CheckoutFlowTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="buyer", email="buyer@example.com", password="pass12345")
        self.client.force_authenticate(user=self.user)
        category = Category.objects.create(name="Laptops")
        self.laptop = Product.objects.create(name="Laptop A", price=Decimal("100000"), stock=5, category=category, vendor=self.user)
        self.mouse = Product.objects.create(
            name="Mouse", price=Decimal("2000"), discount_percentage=10, stock=2, category=category, vendor=self.user
        )

    def add(self, product, quantity=1):
        return self.client.post("/api/v1/carts/add/", {"product_id": product.id, "quantity": quantity}, format="json")

    def test_add_to_cart_returns_cart_with_totals(self):
        res = self.add(self.laptop, 2)
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data["item_count"], 2)
        self.assertEqual(Decimal(res.data["total_price"]), Decimal("200000"))

    def test_discounted_price_is_used_in_cart(self):
        res = self.add(self.mouse, 1)
        # 10% off 2,000
        self.assertEqual(Decimal(res.data["items"][0]["unit_price"]), Decimal("1800"))

    def test_cannot_add_more_than_stock(self):
        res = self.add(self.mouse, 3)
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("left in stock", res.data["detail"])

    def test_update_and_remove_items(self):
        self.add(self.laptop, 1)
        res = self.client.post("/api/v1/carts/update-item/", {"product_id": self.laptop.id, "quantity": 3}, format="json")
        self.assertEqual(res.data["items"][0]["quantity"], 3)
        res = self.client.post("/api/v1/carts/remove/", {"product_id": self.laptop.id}, format="json")
        self.assertEqual(res.data["items"], [])

    def test_place_order_saves_delivery_details_and_reduces_stock(self):
        self.add(self.laptop, 2)
        self.add(self.mouse, 1)
        res = self.client.post("/api/v1/orders/place_order/", CHECKOUT, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(res.data["total_price"]), Decimal("201800"))
        self.assertEqual(res.data["shipping_city"], "Kathmandu")

        self.laptop.refresh_from_db()
        self.assertEqual(self.laptop.stock, 3)
        self.assertEqual(self.client.get("/api/v1/carts/mine/").data["items"], [])

    def test_checkout_validates_phone(self):
        self.add(self.laptop)
        res = self.client.post("/api/v1/orders/place_order/", {**CHECKOUT, "shipping_phone": "12345"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("shipping_phone", res.data)
        self.assertEqual(Order.objects.count(), 0)

    def test_cancel_pending_order_restores_stock(self):
        self.add(self.laptop, 2)
        order_id = self.client.post("/api/v1/orders/place_order/", CHECKOUT, format="json").data["id"]
        res = self.client.post(f"/api/v1/orders/{order_id}/cancel/")
        self.assertEqual(res.data["status"], "cancelled")
        self.laptop.refresh_from_db()
        self.assertEqual(self.laptop.stock, 5)
        # a cancelled order cannot be cancelled again
        res = self.client.post(f"/api/v1/orders/{order_id}/cancel/")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_customers_only_see_their_own_orders(self):
        self.add(self.laptop)
        self.client.post("/api/v1/orders/place_order/", CHECKOUT, format="json")
        other = User.objects.create_user(username="other", email="other@example.com", password="pass12345")
        self.client.force_authenticate(user=other)
        res = self.client.get("/api/v1/orders/")
        self.assertEqual(res.data["count"] if isinstance(res.data, dict) else len(res.data), 0)

    def test_staff_can_change_status_and_see_stats(self):
        self.add(self.laptop)
        order_id = self.client.post("/api/v1/orders/place_order/", CHECKOUT, format="json").data["id"]

        # customers cannot use admin actions
        res = self.client.post(f"/api/v1/orders/{order_id}/set-status/", {"status": "shipped"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

        admin = User.objects.create_user(username="admin", email="admin@example.com", password="pass12345", is_staff=True)
        self.client.force_authenticate(user=admin)
        res = self.client.post(f"/api/v1/orders/{order_id}/set-status/", {"status": "shipped"}, format="json")
        self.assertEqual(res.data["status"], "shipped")
        stats = self.client.get("/api/v1/orders/stats/").data
        self.assertEqual(stats["orders"], 1)
        self.assertEqual(Decimal(stats["revenue"]), Decimal("100000"))

    def test_wishlist_toggle(self):
        res = self.client.post("/api/v1/wishlists/toggle/", {"product_id": self.mouse.id}, format="json")
        self.assertTrue(res.data["saved"])
        self.assertEqual(len(self.client.get("/api/v1/wishlists/mine/").data["items"]), 1)
        res = self.client.post("/api/v1/wishlists/toggle/", {"product_id": self.mouse.id}, format="json")
        self.assertFalse(res.data["saved"])

    def test_cart_requires_login(self):
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.get("/api/v1/carts/mine/").status_code, status.HTTP_401_UNAUTHORIZED)
