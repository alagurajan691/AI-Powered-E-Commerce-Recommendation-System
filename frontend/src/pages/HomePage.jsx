import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, TrendingUp, Bot } from "lucide-react";
import { io } from "socket.io-client";
import { Link } from "react-router-dom";
import { productApi, recommendationApi, interactionApi } from "../api/endpoints";
import { SOCKET_BASE_URL } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import SectionHeader from "../components/ui/SectionHeader";
import RecommendationStrip from "../components/recommendation/RecommendationStrip";

function HomePage() {
  const { user, token, isAuthenticated } = useAuth();
  const { addItem } = useCart();

  const [featured, setFeatured] = useState([]);
  const [trending, setTrending] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [loading, setLoading] = useState(true);
  const [liveNotice, setLiveNotice] = useState("");

  useEffect(() => {
    const fetchHome = async () => {
      setLoading(true);
      try {
        const [featuredRes, trendingRes] = await Promise.all([
          productApi.featured(),
          recommendationApi.trending(8)
        ]);

        setFeatured(featuredRes.items || []);
        setTrending((trendingRes.products || []).map((product) => ({ product, source: "trending" })));

        if (isAuthenticated && user) {
          const recRes = await recommendationApi.forUser(user.id, 8);
          setRecommended(recRes.recommendations || []);
        } else {
          setRecommended([]);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchHome();
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (!isAuthenticated || !user || !token) {
      return undefined;
    }

    const socket = io(SOCKET_BASE_URL, {
      transports: ["websocket"],
      auth: { token }
    });

    socket.emit("subscribe", { userId: user.id });

    socket.on("recommendations:updated", (payload) => {
      setRecommended(payload.recommendations || []);
      setLiveNotice("Live recommendations updated based on your latest activity.");
      setTimeout(() => setLiveNotice(""), 3500);
    });

    return () => {
      socket.disconnect();
    };
  }, [isAuthenticated, token, user]);

  const addToCartWithTracking = async (product) => {
    addItem(product, 1);
    if (isAuthenticated) {
      try {
        await interactionApi.track({ product_id: product._id, action_type: "add_to_cart", metadata: { source: "home" } });
      } catch {
        // Keep cart responsive even if tracking fails.
      }
    }
  };

  const featuredItems = useMemo(
    () => featured.map((product) => ({ product, reason: "Featured by the store", score: 0.9 })),
    [featured]
  );

  return (
    <div className="space-y-10">
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="glass-panel overflow-hidden"
      >
        <div className="grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-center">
          <div className="space-y-4">
            <p className="inline-flex items-center gap-2 rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-brand-700 dark:bg-brand-500/20 dark:text-brand-100">
              <Sparkles size={14} /> AI Commerce Assistant
            </p>
            <h1 className="text-4xl font-extrabold leading-tight md:text-5xl">
              Shop smarter with a recommendation engine that learns in real-time.
            </h1>
            <p className="max-w-xl text-slate-600 dark:text-slate-300">
              Collaborative filtering, content intelligence, and hybrid ranking personalize each product row based on
              your clicks, views, and purchases.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/products" className="btn-primary">Browse Products</Link>
              <Link to="/register" className="btn-secondary">Create Account</Link>
            </div>
            {liveNotice ? (
              <p className="inline-flex items-center gap-2 rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-800 dark:bg-amber-500/20 dark:text-amber-100">
                <Bot size={16} /> {liveNotice}
              </p>
            ) : null}
          </div>

          <div className="rounded-2xl border border-white/50 bg-white/70 p-5 shadow-lift dark:border-slate-700 dark:bg-slate-900/70">
            <h3 className="text-lg font-bold">Trending Momentum</h3>
            <ul className="mt-4 space-y-3">
              {trending.slice(0, 4).map((item, idx) => (
                <li key={item.product._id} className="flex items-center justify-between rounded-xl bg-white/70 px-3 py-2 dark:bg-slate-800/70">
                  <span className="line-clamp-1 text-sm font-medium">{idx + 1}. {item.product.title}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 dark:text-brand-300">
                    <TrendingUp size={13} /> Hot
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </motion.section>

      <section>
        <SectionHeader
          eyebrow="Personalized"
          title="Recommended for You"
          subtitle={isAuthenticated ? "Powered by hybrid AI ranking" : "Log in to unlock personal recommendations"}
        />
        <RecommendationStrip items={recommended} loading={loading && isAuthenticated} onAddToCart={addToCartWithTracking} />
      </section>

      <section>
        <SectionHeader eyebrow="Store Picks" title="Featured Products" subtitle="Top-performing products curated by the catalog team" />
        <RecommendationStrip items={featuredItems} loading={loading} onAddToCart={addToCartWithTracking} />
      </section>

      <section>
        <SectionHeader eyebrow="Viral Now" title="Trending Products" subtitle="Weighted by views, carts, and purchases in the last week" />
        <RecommendationStrip items={trending} loading={loading} onAddToCart={addToCartWithTracking} />
      </section>
    </div>
  );
}

export default HomePage;
