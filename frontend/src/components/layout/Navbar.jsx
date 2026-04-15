import { ShoppingCart, UserRound, Search, LogOut } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import ThemeToggle from "../ui/ThemeToggle";

function Navbar() {
  const { count } = useCart();
  const { user, logout } = useAuth();
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const onSearchSubmit = (event) => {
    event.preventDefault();
    navigate("/products?search=" + encodeURIComponent(search.trim()));
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/40 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
      <div className="mx-auto flex w-full max-w-7xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="text-xl font-extrabold tracking-tight text-brand-700 dark:text-brand-300">
          ShopAI
        </Link>

        <form onSubmit={onSearchSubmit} className="relative hidden flex-1 md:block">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search headphones, shoes, kitchen tools..."
            className="input-base pl-9"
          />
        </form>

        <nav className="ml-auto flex items-center gap-2">
          <NavLink to="/products" className="rounded-lg px-3 py-2 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800">
            Products
          </NavLink>

          <NavLink to="/cart" className="relative rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800">
            <ShoppingCart size={20} />
            {count ? (
              <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">
                {count}
              </span>
            ) : null}
          </NavLink>

          <ThemeToggle />

          {user ? (
            <>
              <span className="hidden items-center gap-1 rounded-lg bg-brand-100 px-2 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-200 sm:inline-flex">
                <UserRound size={14} /> {user.name.split(" ")[0]}
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                aria-label="Log out"
              >
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <Link to="/login" className="btn-secondary text-sm">
              Sign In
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
