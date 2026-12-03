import re

from django.contrib.auth import get_user_model
from django.db.models import Count, Sum
from rest_framework import serializers, status, viewsets
from rest_framework.response import Response
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.decorators import action

from apps.cart.models import CartItem
from apps.orders.models import Order
from apps.orders.api.serializers import (
    OrderSerializer,
    OrderDetailSerializer,
)
from apps.orders.services import cancel_order, create_order_from_cart
from apps.products.models import Product


class CheckoutSerializer(serializers.Serializer):
    """Delivery details sent with POST /orders/place_order/."""

    shipping_name = serializers.CharField(max_length=120)
    shipping_phone = serializers.CharField(max_length=20)
    shipping_address = serializers.CharField(max_length=255)
    shipping_city = serializers.CharField(max_length=80)
    payment_method = serializers.ChoiceField(choices=Order.PAYMENT_METHOD_CHOICES, default="cod")
    note = serializers.CharField(required=False, allow_blank=True, default="")

    def validate_shipping_name(self, value):
        if len(value.strip()) < 3:
            raise serializers.ValidationError("Enter your full name.")
        return value.strip()

    def validate_shipping_phone(self, value):
        value = value.strip().replace(" ", "")
        if not re.fullmatch(r"9[78]\d{8}", value):
            raise serializers.ValidationError("Enter a 10-digit mobile number starting with 98 or 97.")
        return value


class OrderViewSet(viewsets.ModelViewSet):
    """
    Customers see and manage their own orders. Staff see every order and
    can move an order through its statuses.
    """
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "head", "options"]

    def get_queryset(self):
        qs = Order.objects.select_related("user").prefetch_related("items__product").order_by("-created_at")
        if self.request.user.is_staff:
            return qs
        return qs.filter(user=self.request.user)

    def get_serializer_class(self):
        if self.action == "retrieve":
            return OrderDetailSerializer
        if self.action == "place_order":
            return CheckoutSerializer
        return OrderSerializer

    def create(self, request, *args, **kwargs):
        # normal creation is not allowed, use place_order endpoint
        return Response(
            {"detail": "Use POST /api/v1/orders/place_order/ to create an order from your cart."},
            status=status.HTTP_405_METHOD_NOT_ALLOWED,
        )

    @action(detail=False, methods=["post"])
    def place_order(self, request):
        if not CartItem.objects.filter(cart__user=request.user).exists():
            return Response({"detail": "Cart is empty"}, status=status.HTTP_400_BAD_REQUEST)
        checkout = CheckoutSerializer(data=request.data)
        checkout.is_valid(raise_exception=True)
        try:
            order = create_order_from_cart(request.user, checkout.validated_data)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if order.user_id != request.user.id and not request.user.is_staff:
            return Response(status=status.HTTP_404_NOT_FOUND)
        try:
            cancel_order(order)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(OrderSerializer(order).data)

    @action(detail=True, methods=["post"], url_path="set-status", permission_classes=[IsAdminUser])
    def set_status(self, request, pk=None):
        order = self.get_object()
        new_status = request.data.get("status")
        if new_status not in dict(Order.STATUS_CHOICES):
            return Response({"detail": "Unknown status"}, status=status.HTTP_400_BAD_REQUEST)
        if new_status == "cancelled":
            try:
                cancel_order(order)
            except ValueError as e:
                return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        else:
            order.status = new_status
            order.save(update_fields=["status"])
        return Response(OrderSerializer(order).data)

    @action(detail=False, methods=["get"], permission_classes=[IsAdminUser])
    def stats(self, request):
        """Numbers for the admin dashboard."""
        orders = Order.objects.exclude(status="cancelled")
        by_status = dict(Order.objects.values_list("status").annotate(n=Count("id")))
        return Response({
            "orders": Order.objects.count(),
            "revenue": orders.aggregate(total=Sum("total_price"))["total"] or 0,
            "pending": by_status.get("pending", 0),
            "by_status": by_status,
            "products": Product.objects.count(),
            "low_stock": Product.objects.filter(stock__lte=3).count(),
            "customers": get_user_model().objects.filter(role="USER", is_staff=False).count(),
        })
