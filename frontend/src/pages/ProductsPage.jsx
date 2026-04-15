import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";
import { interactionApi, productApi } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import ProductCard from "../components/ui/ProductCard";
import SkeletonCard from "../components/ui/SkeletonCard";
import SectionHeader from "../components/ui/SectionHeader";

function ProductsPage() {
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const [searchParams] = useSearchParams();

  const initialSearch = searchParams.get("search") || "";

  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("latest");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const response = await productApi.list({
          limit: 30,
          sort,
          search: search.trim() || undefined,
          category: category === "all" ? undefined : category
        });
        setProducts(response.items || []);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [search, category, sort]);

  const categories = useMemo(() => ["all", ...new Set(products.map((product) => product.category))], [products]);

  const addToCartWithTracking = async (product) => {
    addItem(product, 1);
    if (isAuthenticated) {
      try {
        await interactionApi.track({ product_id: product._id, action_type: "add_to_cart", metadata: { source: "listing" } });
      } catch {
        // Non-blocking analytics call.
      }
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Catalog"
        title="Product Listing"
        subtitle="Filter, sort, and explore products personalized by AI behavior signals"
      />

      <div className="glass-panel flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <input
            className="input-base"
            placeholder="Search products..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="flex items-center gap-2">
          <SlidersHorizontal size={16} className="text-slate-500" />
          <select className="input-base min-w-36" value={category} onChange={(event) => setCategory(event.target.value)}>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select className="input-base min-w-36" value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="latest">Latest</option>
            <option value="rating">Top Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 8 }).map((_, idx) => <SkeletonCard key={idx} />)
          : products.map((product) => (
              <ProductCard key={product._id} product={product} onAddToCart={addToCartWithTracking} />
            ))}
      </div>
    </div>
  );
}

export default ProductsPage;
