from django.http import Http404
from rest_framework import viewsets, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from apps.cart.models import Cart
from apps.cart.api.serializers import CartSerializer
from apps.cart.services import get_or_create_cart, add_to_cart, remove_from_cart, clear_cart, set_item_quantity
from rest_framework.decorators import action


def _int(value, default=None):
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


class CartViewSet(viewsets.ModelViewSet):
    """
    The signed-in user's cart.

    The storefront uses the collection routes, which always work on the
    caller's own cart, so the client never needs to know the cart id:

        GET    /api/v1/carts/mine/
        POST   /api/v1/carts/add/          {"product_id": 1, "quantity": 2}
        POST   /api/v1/carts/update-item/  {"product_id": 1, "quantity": 3}
        POST   /api/v1/carts/remove/       {"product_id": 1}
        POST   /api/v1/carts/clear/
    """
    serializer_class = CartSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        return Cart.objects.filter(user=self.request.user).prefetch_related("items__product")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def _cart_response(self, request, code=status.HTTP_200_OK):
        cart = get_or_create_cart(request.user)
        cart = self.get_queryset().get(pk=cart.pk)
        return Response(self.get_serializer(cart).data, status=code)

    # GET /api/v1/carts/mine/
    @action(detail=False, methods=["get"])
    def mine(self, request):
        return self._cart_response(request)

    # POST /api/v1/carts/add/
    @action(detail=False, methods=["post"])
    def add(self, request):
        product_id = request.data.get("product_id")
        quantity = _int(request.data.get("quantity", 1))
        if not product_id or quantity is None:
            return Response({"detail": "product_id and a whole-number quantity are required"}, status=status.HTTP_400_BAD_REQUEST)
        try:
            add_to_cart(user=request.user, product_id=product_id, quantity=quantity)
        except Http404:
            return Response({"detail": "Product not found"}, status=status.HTTP_404_NOT_FOUND)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return self._cart_response(request, status.HTTP_201_CREATED)

    # POST /api/v1/carts/update-item/
    @action(detail=False, methods=["post"], url_path="update-item")
    def update_item(self, request):
        product_id = request.data.get("product_id")
        quantity = _int(request.data.get("quantity"))
        if not product_id or quantity is None:
            return Response({"detail": "product_id and quantity are required"}, status=status.HTTP_400_BAD_REQUEST)
        try:
            set_item_quantity(request.user, product_id, quantity)
        except Http404:
            return Response({"detail": "That product is not in your cart"}, status=status.HTTP_404_NOT_FOUND)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return self._cart_response(request)

    # POST /api/v1/carts/remove/
    @action(detail=False, methods=["post"])
    def remove(self, request):
        remove_from_cart(user=request.user, product_id=request.data.get("product_id"))
        return self._cart_response(request)

    # POST /api/v1/carts/clear/
    @action(detail=False, methods=["post"])
    def clear(self, request):
        clear_cart(request.user)
        return self._cart_response(request)

    # Older detail routes, kept for existing API clients.
    # POST /api/v1/carts/{pk}/add_product/
    @action(detail=True, methods=["post"])
    def add_product(self, request, pk=None):
        product_id = request.data.get("product_id")
        quantity = _int(request.data.get("quantity", 1), 1)

        try:
            item = add_to_cart(user=request.user, product_id=product_id, quantity=quantity)
            return Response(
                {"detail": f"{item.quantity} x {item.product.name} added to cart"},
                status=status.HTTP_201_CREATED,

            )
        except (ValueError, Http404) as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    # DELETE /api/v1/carts/{pk}/remove_product/
    @action(detail=True, methods=["delete"])
    def remove_product(self, request, pk=None):
        product_id = request.data.get("product_id")
        remove_from_cart(user = request.user, product_id = product_id)
        return Response({"detail": "Product removed from cart"}, status=status.HTTP_204_NO_CONTENT)

    # DELETE /api/v1/carts/{pk}/clear_cart/
    @action(detail=True, methods=["delete"])
    def clear_cart(self, request, pk=None):
        clear_cart(request.user)
        return Response({"detail": "Cart cleared"}, status=status.HTTP_204_NO_CONTENT)
