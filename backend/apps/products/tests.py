"""API contract tests for the product comparison feature (GH-CMP-03, GH-CMP-07).

The comparison page stores product slugs in the browser and asks
GET /api/v1/products/<slug>/ for each one, so these tests pin down the parts
of that response the comparison table depends on.
"""
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework import status
from rest_framework.test import APITestCase

from apps.products.models import Category, Product, ProductSpecification

User = get_user_model()


class CompareProductContractTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        vendor = User.objects.create_user(username="vendor", email="vendor@example.com", password="Vendor123!")
        laptops = Category.objects.create(name="Laptops")
        cls.laptop = Product.objects.create(
            vendor=vendor, category=laptops, name="Asus TUF A15", brand="Asus",
            price=Decimal("145000.00"), stock=4, warranty="2 years",
        )
        cls.other = Product.objects.create(
            vendor=vendor, category=laptops, name="Lenovo LOQ 15", brand="Lenovo",
            price=Decimal("132000.00"), stock=0,
        )
        cls.hidden = Product.objects.create(
            vendor=vendor, category=laptops, name="Old Model X", price=Decimal("50000.00"),
            is_available=False,
        )
        ProductSpecification.objects.create(product=cls.laptop, key="CPU", value="Ryzen 7 7735HS")
        ProductSpecification.objects.create(product=cls.laptop, key="RAM", value="16GB DDR5")
        ProductSpecification.objects.create(product=cls.other, key="RAM", value="8GB")

    def setUp(self):
        cache.clear()  # anonymous product reads are cached

    def url(self, slug):
        return f"/api/v1/products/{slug}/"

    def test_product_is_found_by_its_slug(self):
        self.assertEqual(self.laptop.slug, "asus-tuf-a15")
        res = self.client.get(self.url(self.laptop.slug))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["name"], "Asus TUF A15")

    def test_response_has_every_field_the_table_shows(self):
        res = self.client.get(self.url(self.laptop.slug))
        for field in ["price", "final_price", "brand", "category", "stock", "is_available",
                      "avg_rating", "review_count", "warranty", "expected_delivery",
                      "free_shipping", "thumbnail_url", "specifications"]:
            self.assertIn(field, res.data, field)

    def test_specifications_are_key_value_pairs(self):
        res = self.client.get(self.url(self.laptop.slug))
        specs = {s["key"]: s["value"] for s in res.data["specifications"]}
        self.assertEqual(specs, {"CPU": "Ryzen 7 7735HS", "RAM": "16GB DDR5"})

    def test_optional_fields_can_be_empty_without_error(self):
        # the frontend shows these as "Not provided"
        res = self.client.get(self.url(self.other.slug))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIsNone(res.data["warranty"])
        self.assertEqual(res.data["stock"], 0)

    def test_unknown_slug_returns_404(self):
        res = self.client.get(self.url("does-not-exist"))
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)

    def test_hidden_product_is_not_served_to_shoppers(self):
        # a product hidden after it was shortlisted must trigger the page's error state
        res = self.client.get(self.url(self.hidden.slug))
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)

    def test_comparison_is_read_only_for_shoppers(self):
        res = self.client.patch(self.url(self.laptop.slug), {"price": "1.00"}, format="json")
        self.assertIn(res.status_code, (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN))
        self.laptop.refresh_from_db()
        self.assertEqual(self.laptop.price, Decimal("145000.00"))
