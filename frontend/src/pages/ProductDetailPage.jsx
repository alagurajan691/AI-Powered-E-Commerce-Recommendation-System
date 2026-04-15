import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useParams } from "react-router-dom";
import { ShoppingCart, Tag } from "lucide-react";
import { interactionApi, productApi, recommendationApi } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import SectionHeader from "../components/ui/SectionHeader";
import RecommendationStrip from "../components/recommendation/RecommendationStrip";

function ProductDetailPage() {
  const { productId } = useParams();
  const { user, isAuthenticated } = useAuth();
  const { addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [productRes, similarRes] = await Promise.all([
          productApi.detail(productId),
          recommendationApi.similar(productId, user?.id, 8)
        ]);

        setProduct(productRes.item);
        setSimilar(similarRes.recommendations || []);

        if (isAuthenticated) {
          await interactionApi.track({
            product_id: productId,
            action_type: "view",
            metadata: { source: "detail" }
          });
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [productId, user, isAuthenticated]);

  const addToCartWithTracking = async (targetProduct) => {
    addItem(targetProduct, 1);
    if (isAuthenticated) {
      try {
        await interactionApi.track({
          product_id: targetProduct._id,
          action_type: "add_to_cart",
          metadata: { source: "detail" }
        });
      } catch {
        // Keep UX fast even if analytics call fails.
      }
    }
  };

  if (loading) {
    return <div className="glass-panel">Loading product...</div>;
  }

  if (!product) {
    return <div className="glass-panel">Product not found.</div>;
  }

  return (
    <div className="space-y-10">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel grid gap-8 lg:grid-cols-[1.1fr_1fr]"
      >
        <img
          src={product.images?.[0] || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800"}
          alt={product.title}
          className="h-80 w-full rounded-2xl object-cover lg:h-full"
        />

        <div className="space-y-4">
          <p className="inline-flex items-center gap-2 rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-brand-700 dark:bg-brand-500/20 dark:text-brand-100">
            <Tag size={14} /> {product.category}
          </p>
          <h1 className="text-3xl font-extrabold">{product.title}</h1>
          <p className="text-slate-600 dark:text-slate-300">{product.description}</p>

          <div className="flex flex-wrap gap-2">
            {(product.tags || []).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                #{tag}
              </span>
            ))}
          </div>

          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-500/40 dark:bg-brand-500/10">
            <p className="text-sm text-slate-600 dark:text-slate-300">Price</p>
            <p className="text-3xl font-bold text-brand-700 dark:text-brand-300">${product.price.toFixed(2)}</p>
          </div>

          <button className="btn-primary w-full gap-2 sm:w-auto" onClick={() => addToCartWithTracking(product)}>
            <ShoppingCart size={16} /> Add to Cart
          </button>
        </div>
      </motion.section>

      <section>
        <SectionHeader
          eyebrow="Similar Products"
          title="You may also like"
          subtitle="Content-based recommendations powered by category and tag similarity"
        />
        <RecommendationStrip items={similar} loading={false} onAddToCart={addToCartWithTracking} />
      </section>
    </div>
  );
}

export default ProductDetailPage;
