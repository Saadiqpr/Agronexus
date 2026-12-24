"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { MapPin, ShoppingCart } from "lucide-react";
import { api } from "@/lib/api";

type Product = {
  id: string;
  name: string;
  description: string;
  pricePkr: string;
  stock: string;
  weightUnit: string;
  city: string;
  province: string;
  images: { url: string }[];
  category: { name: string };
  seller: { id: string };
};

export default function ProductDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      api<Product>(`/api/v1/products/${params.id}`)
        .then(setProduct)
        .catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to load product"));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [params.id]);

  async function addToCart() {
    if (!product) return;
    try {
      await api("/api/v1/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId: product.id, quantity: Number(quantity) }),
      });
      router.push("/cart");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to add to cart");
    }
  }

  async function messageSeller() {
    try {
      await api("/api/v1/messages/conversations", {
        method: "POST",
        body: JSON.stringify({ userId: product!.seller.id }),
      });
      router.push("/messages");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to start conversation");
    }
  }

  if (!product) {
    return <main className="grid min-h-screen place-items-center bg-[#F6F8F4]">{error || "Loading product..."}</main>;
  }

  return (
    <main className="min-h-screen bg-[#F6F8F4]">
      <nav className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <a href="/" className="font-bold text-[#123D2B]">AgroNexus</a>
          <a href="/marketplace" className="text-sm">Back to marketplace</a>
        </div>
      </nav>
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-2">
        <div className="overflow-hidden rounded-3xl bg-[#EDF3E8]">
          <img src={product.images[0]?.url || "/fields.jpg"} alt={product.name} className="h-[480px] w-full object-cover" />
        </div>
        <div>
          <span className="text-sm font-bold text-[#237A4B]">{product.category.name}</span>
          <h1 className="mt-3 text-4xl font-semibold">{product.name}</h1>
          <p className="mt-3 flex items-center gap-1 text-stone-500"><MapPin size={16} />{product.city}, {product.province}</p>
          <p className="mt-6 text-3xl font-bold">PKR {Number(product.pricePkr).toLocaleString()} <span className="text-sm font-normal text-stone-500">/ {product.weightUnit}</span></p>
          <p className="mt-6 leading-7 text-stone-600">{product.description}</p>
          <p className="mt-5 text-sm font-semibold">{product.stock} {product.weightUnit} available</p>
          <div className="mt-8 flex gap-3">
            <input type="number" min="0.001" step="0.001" value={quantity} onChange={(event) => setQuantity(event.target.value)} className="h-12 w-28 rounded-lg border border-stone-300 px-3" />
            <button onClick={() => void addToCart()} className="flex h-12 items-center gap-2 rounded-lg bg-[#123D2B] px-5 font-bold text-white"><ShoppingCart size={18} />Add to cart</button>
            <button onClick={() => void messageSeller()} className="h-12 rounded-lg border border-[#237A4B] px-4 font-bold text-[#237A4B]">Message seller</button>
          </div>
          {error && <p className="mt-4 text-sm text-red-700">{error}</p>}
        </div>
      </section>
    </main>
  );
}
