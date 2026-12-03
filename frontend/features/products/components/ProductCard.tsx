"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingCart, Clock, Eye, Star } from "lucide-react";
import type { Product } from "@/features/products/types/product";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/features/auth/AuthProvider";
import AuthModal from "@/features/auth/components/AuthModal";
import { useCart } from "@/features/cart/CartProvider";
import { useCompare } from "@/features/compare/CompareProvider";

const ProductCard = ({ product }: { product: Product }) => {
  const { user } = useAuth();
  const { addToCart, toggleWishlist, wishlistIds } = useCart();
  const compare = useCompare();
  const [isHovered, setIsHovered] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [notice, setNotice] = useState("");
  const [adding, setAdding] = useState(false);
  const isWishlisted = wishlistIds.has(product.id);
  const compareSlug = product.slug ?? "";
  const isCompared = compareSlug ? compare.contains(compareSlug) : false;
  const href = product.slug ? `/products/${product.slug}` : "/products";

  const formatPrice = (price: number) =>
    `NRs. ${price.toLocaleString("en-IN")}`;

  const flash = (text: string) => {
    setNotice(text);
    window.setTimeout(() => setNotice(""), 2500);
  };

  const handleAddToCart = async () => {
    if (!user) return setShowAuth(true);
    setAdding(true);
    try {
      await addToCart(product.id, 1);
      flash("Added to cart");
    } catch (err) {
      flash(err instanceof ApiError ? err.message : "Could not add to cart");
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async () => {
    if (!user) return setShowAuth(true);
    try {
      await toggleWishlist(product.id);
    } catch {
      flash("Could not update wishlist");
    }
  };

  const handleCompare = () => {
    if (!compareSlug) return;
    if (isCompared) {
      compare.remove(compareSlug);
      flash("Removed from comparison");
      return;
    }
    if (!compare.add(compareSlug)) {
      flash("You can compare up to three products. Remove one to add another.");
      return;
    }
    flash("Added to comparison");
  };

  const getStatusButton = () => {
    switch (product.status) {
      case "in-stock":
        return (
          <button
            onClick={handleAddToCart}
            disabled={adding}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 px-3 rounded-lg transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 flex items-center justify-center space-x-2 text-sm disabled:opacity-60"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>{adding ? "Adding…" : "Add to Cart"}</span>
          </button>
        );
      case "out-of-stock":
        return (
          <button
            disabled
            className="w-full bg-gray-400 text-white font-semibold py-2.5 px-3 rounded-lg cursor-not-allowed opacity-70 text-sm"
          >
            Out of Stock
          </button>
        );
      case "coming-soon":
        return (
          <button className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-2.5 px-3 rounded-lg transition-all duration-300 flex items-center justify-center space-x-2 text-sm">
            <Clock className="w-4 h-4" />
            <span>Coming Soon</span>
          </button>
        );
    }
  };

  return (
    <div
      className="relative bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 hover:border-red-200 group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Product Image Section */}
      <div className="relative h-56 md:h-64 bg-gray-50">
        {/* Badges */}
        {product.isNew && (
          <div className="absolute top-2 left-2 bg-green-600 text-white px-2 py-0.5 rounded-full text-[10px] font-bold z-10">
            NEW
          </div>
        )}
        {product.discount > 0 && (
          <div className="absolute top-2 right-2 bg-red-600 text-white px-2 py-0.5 rounded-full text-[10px] font-bold z-10">
            -{product.discount}%
          </div>
        )}

        {/* Wishlist Button */}
        <button
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={isWishlisted}
          onClick={handleWishlist}
          className={`absolute top-10 right-2 p-1.5 rounded-full transition-all duration-300 z-10 ${
            isWishlisted
              ? "bg-red-600 text-white hover:bg-red-700"
              : "bg-white text-gray-600 hover:bg-red-50 hover:text-red-600"
          } shadow hover:shadow-md`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? "fill-current" : ""}`} />
        </button>

        {/* Quick View */}
        <button
          aria-label="quick view button"
          className={`absolute bottom-2 right-2 p-1.5 rounded-full bg-white text-gray-600 hover:bg-red-50 hover:text-red-600 shadow transition-all duration-300 z-10 ${
            isHovered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
          }`}
        >
          <Eye className="w-4 h-4" />
        </button>

        {/* Next.js Optimized Image */}
        <Link href={href} aria-label={product.name} className="absolute inset-0">
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw,
                   (max-width: 1200px) 50vw,
                   25vw"
            className="object-cover p-4 transition-transform duration-300 group-hover:scale-105"
            priority={product.isNew}
          />
        </Link>
      </div>

      {/* Product Details */}
      <div className="p-4 space-y-2">
        {/* Product Name */}
        <h3 className="text-sm font-medium text-gray-900 line-clamp-2 hover:text-red-600 transition-colors duration-300">
          <Link href={href}>{product.name}</Link>
        </h3>

        {/* Rating */}
        {product.rating ? (
          <div className="flex items-center space-x-1">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`w-3.5 h-3.5 ${
                  i < Math.floor(product.rating!)
                    ? "text-yellow-400 fill-current"
                    : "text-gray-300"
                }`}
              />
            ))}
            {product.reviewCount ? (
              <span className="text-xs text-gray-500">
                ({product.reviewCount})
              </span>
            ) : null}
          </div>
        ) : null}

        {/* Pricing */}
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-lg font-bold text-gray-900">
              {formatPrice(product.currentPrice)}
            </span>
            {product.originalPrice > product.currentPrice && (
              <span className="text-sm text-gray-500 line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>

          {product.freeShipping && (
            <span className="inline-block mt-1 text-xs text-green-600 font-medium bg-green-50 px-1 py-0.5 rounded">
              Free Shipping
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="pt-2 space-y-2">
          {getStatusButton()}
          {notice && (
            <p role="status" className="text-center text-xs font-medium text-green-700">
              {notice}
            </p>
          )}
          <label className="flex items-center space-x-1 text-xs text-gray-600 hover:text-red-600 cursor-pointer">
            <input
              type="checkbox"
              checked={isCompared}
              disabled={!compare.ready || !compareSlug || (!isCompared && compare.count >= 3)}
              onChange={handleCompare}
              aria-label={`Compare ${product.name}`}
              className="w-3.5 h-3.5 text-red-600 border-gray-300 rounded focus:ring-red-500"
            />
            <span>Add to Compare</span>
          </label>
          {compare.count > 0 && (
            <Link href="/compare" className="inline-flex text-xs font-semibold text-red-700 hover:underline">
              Compare selected ({compare.count})
            </Link>
          )}
        </div>
      </div>
      {showAuth && <AuthModal isOpen onClose={() => setShowAuth(false)} initialMode="login" />}
    </div>
  );
};

export default ProductCard;
