import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { interactionApi } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import SectionHeader from "../components/ui/SectionHeader";

function CartPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { items, subtotal, clearCart, updateQuantity, removeItem } = useCart();
  const [checkingOut, setCheckingOut] = useState(false);
  const [message, setMessage] = useState("");

  const checkout = async () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    if (!items.length) {
      return;
    }

    setCheckingOut(true);
    setMessage("");

    try {
      await Promise.all(
        items.map((item) =>
          interactionApi.track({
            product_id: item.product._id,
            action_type: "purchase",
            metadata: { source: "cart" }
          })
        )
      );

      clearCart();
      setMessage("Purchase successful. Recommendations will refresh from your order history.");
    } catch (error) {
      setMessage(error.message || "Checkout failed");
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Your Cart"
        title="Checkout"
        subtitle="Purchases are tracked for real-time recommendation updates"
      />

      {items.length === 0 ? (
        <div className="glass-panel text-center">
          <p className="text-lg font-semibold">Your cart is empty</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Add products to see personalized checkout.</p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-4">
            {items.map((item) => (
              <article key={item.product._id} className="glass-panel flex flex-col gap-4 sm:flex-row sm:items-center">
                <img
                  src={item.product.images?.[0] || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800"}
                  alt={item.product.title}
                  className="h-24 w-full rounded-xl object-cover sm:w-32"
                />
                <div className="flex-1">
                  <h3 className="font-semibold">{item.product.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300">${item.product.price.toFixed(2)} each</p>
                </div>

                <div className="flex items-center gap-2">
                  <button className="btn-secondary !p-2" onClick={() => updateQuantity(item.product._id, item.quantity - 1)}>
                    <Minus size={14} />
                  </button>
                  <span className="w-8 text-center font-semibold">{item.quantity}</span>
                  <button className="btn-secondary !p-2" onClick={() => updateQuantity(item.product._id, item.quantity + 1)}>
                    <Plus size={14} />
                  </button>
                </div>

                <button className="text-sm font-semibold text-rose-600" onClick={() => removeItem(item.product._id)}>
                  Remove
                </button>
              </article>
            ))}
          </div>

          <aside className="glass-panel space-y-4">
            <h3 className="text-xl font-bold">Order Summary</h3>
            <div className="flex items-center justify-between text-sm">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span>Shipping</span>
              <span>Free</span>
            </div>
            <div className="border-t border-dashed border-slate-300 pt-3 text-lg font-bold dark:border-slate-700">
              Total: ${subtotal.toFixed(2)}
            </div>

            <button className="btn-primary w-full gap-2" onClick={checkout} disabled={checkingOut}>
              <ShoppingBag size={16} /> {checkingOut ? "Processing..." : "Complete Purchase"}
            </button>
            {message ? <p className="text-sm text-brand-700 dark:text-brand-300">{message}</p> : null}
          </aside>
        </div>
      )}
    </div>
  );
}

export default CartPage;
