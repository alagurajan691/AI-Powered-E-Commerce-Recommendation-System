import { motion } from "framer-motion";
import ProductCard from "../ui/ProductCard";
import SkeletonCard from "../ui/SkeletonCard";

function RecommendationStrip({ items, loading, onAddToCart }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <SkeletonCard key={idx} />
        ))}
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="glass-panel text-center text-sm text-slate-600 dark:text-slate-300">
        Recommendations will appear once we have enough behavior signals.
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {items.map((item) => (
        <ProductCard
          key={item.product._id}
          product={item.product}
          reason={item.reason}
          score={item.score}
          onAddToCart={onAddToCart}
        />
      ))}
    </motion.div>
  );
}

export default RecommendationStrip;
