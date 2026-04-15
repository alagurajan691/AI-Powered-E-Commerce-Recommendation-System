import { motion } from "framer-motion";
import { ShoppingCart, Star } from "lucide-react";
import { Link } from "react-router-dom";

function ProductCard({ product, reason, score, onAddToCart }) {
  const image = product.images?.[0] || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800";

  return (
    <motion.article
      layout
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 280, damping: 20 }}
      className="glass-panel group flex h-full flex-col"
    >
      <Link to={"/products/" + product._id} className="relative overflow-hidden rounded-xl">
        <img
          src={image}
          alt={product.title}
          className="h-44 w-full rounded-xl object-cover transition duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2 py-1 text-xs font-medium text-white">
          {product.category}
        </span>
      </Link>

      <div className="mt-4 flex flex-1 flex-col gap-3">
        <div>
          <h3 className="line-clamp-2 text-lg font-semibold">{product.title}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{product.description}</p>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-xl font-bold text-brand-700 dark:text-brand-300">${product.price.toFixed(2)}</span>
          <span className="inline-flex items-center gap-1 text-amber-500">
            <Star size={16} fill="currentColor" />
            {Number(product.rating || 4.3).toFixed(1)}
          </span>
        </div>

        {reason ? (
          <p className="rounded-lg bg-brand-100/60 px-3 py-2 text-xs text-brand-800 dark:bg-brand-500/20 dark:text-brand-100">
            {reason}
            {typeof score === "number" ? " (" + (score * 100).toFixed(0) + "% match)" : ""}
          </p>
        ) : null}

        <button className="btn-primary mt-auto w-full gap-2" onClick={() => onAddToCart(product)}>
          <ShoppingCart size={16} /> Add to Cart
        </button>
      </div>
    </motion.article>
  );
}

export default ProductCard;
