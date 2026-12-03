from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from apps.wishlist.models import Wishlist, WishlistItem
from .serializers import WishlistSerializer
from apps.products.models import Product

class WishlistViewSet(viewsets.ModelViewSet):
    """
    The signed-in user's wishlist.

        GET  /api/v1/wishlists/mine/
        POST /api/v1/wishlists/toggle/   {"product_id": 1}
    """
    serializer_class = WishlistSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Return only wishlists for the logged-in user
        return Wishlist.objects.filter(user=self.request.user).prefetch_related("items__product")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def _mine(self, request):
        wishlist = self.get_queryset().first()
        if wishlist is None:
            wishlist = Wishlist.objects.create(user=request.user)
        return wishlist

    @action(detail=False, methods=["get"])
    def mine(self, request):
        return Response(self.get_serializer(self._mine(request)).data)

    @action(detail=False, methods=["post"])
    def toggle(self, request):
        """Add the product if it is not saved yet, otherwise remove it."""
        wishlist = self._mine(request)
        try:
            product = Product.objects.get(id=request.data.get("product_id"))
        except (Product.DoesNotExist, ValueError, TypeError):
            return Response({"detail": "Product not found"}, status=status.HTTP_404_NOT_FOUND)
        item = WishlistItem.objects.filter(wishlist=wishlist, product=product).first()
        if item:
            item.delete()
            saved = False
        else:
            WishlistItem.objects.create(wishlist=wishlist, product=product)
            saved = True
        return Response({"saved": saved, "product_ids": list(wishlist.items.values_list("product_id", flat=True))})

    @action(detail=True, methods=["post"])
    def add_product(self, request, pk=None):
        wishlist = self.get_object()
        product_id = request.data.get('product_id')
        try:
            product = Product.objects.get(id=product_id)
        except Product.DoesNotExist:
            return Response({"detail": "Product not found"}, status=status.HTTP_404_NOT_FOUND)

        item, created = WishlistItem.objects.get_or_create(wishlist=wishlist, product=product)
        if not created:
            return Response({"detail": "Product already in wishlist"}, status=status.HTTP_400_BAD_REQUEST)

        return Response({"detail": "Product added to wishlist"}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def remove_product(self, request, pk=None):
        wishlist = self.get_object()
        product_id = request.data.get('product_id')
        try:
            item = WishlistItem.objects.get(wishlist=wishlist, product_id=product_id)
            item.delete()
            return Response({"detail": "Product removed from wishlist"}, status=status.HTTP_204_NO_CONTENT)
        except WishlistItem.DoesNotExist:
            return Response({"detail": "Product not in wishlist"}, status=status.HTTP_404_NOT_FOUND)
