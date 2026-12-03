from rest_framework import serializers
from apps.cart.models import Cart, CartItem

class CartItemSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source='product.name', read_only = True)
    product_slug = serializers.ReadOnlyField(source='product.slug')
    unit_price = serializers.DecimalField(source='product.final_price', max_digits=10, decimal_places=2, read_only=True)
    stock = serializers.ReadOnlyField(source='product.stock')
    thumbnail_url = serializers.SerializerMethodField()
    subtotal = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = CartItem
        fields = ['id', 'product', 'product_name', 'product_slug', 'unit_price', 'stock', 'thumbnail_url', 'quantity', 'subtotal']

    def get_thumbnail_url(self, obj):
        thumb = obj.product.thumbnail
        if not thumb:
            return None
        url = thumb.url
        request = self.context.get("request")
        if request is not None and url.startswith("/"):
            return request.build_absolute_uri(url)
        return url

class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True) # creates a nested serializer, where the items field in the Cart response will be a list of serialized CartItem objects, each formatted by the CartItemSerializer.
    total_price = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    item_count = serializers.SerializerMethodField()

    class Meta: # A special class used to provide metadata about the serializer's configuration.
        model = Cart
        fields = ["id", "user", "items", "item_count", "total_price"]
        read_only_fields = ["user"]

    def get_item_count(self, obj):
        return sum(item.quantity for item in obj.items.all())
