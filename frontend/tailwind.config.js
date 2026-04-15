/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Sora", "sans-serif"],
        body: ["Space Grotesk", "sans-serif"]
      },
      colors: {
        brand: {
          50: "#f3faf6",
          100: "#def5e8",
          200: "#bee9d2",
          300: "#8ad8b2",
          400: "#58c391",
          500: "#2ea96f",
          600: "#238557",
          700: "#1f6948",
          800: "#1d533c",
          900: "#1a4432"
        }
      },
      boxShadow: {
        card: "0 14px 40px -24px rgba(12, 48, 35, 0.5)",
        lift: "0 20px 40px -25px rgba(0, 0, 0, 0.35)"
      },
      backgroundImage: {
        "mesh-light": "radial-gradient(circle at 15% 20%, rgba(46,169,111,0.16), transparent 46%), radial-gradient(circle at 82% 0%, rgba(249,180,70,0.18), transparent 40%), linear-gradient(170deg, #f7faf8, #edf7f2 52%, #f4f8f6)",
        "mesh-dark": "radial-gradient(circle at 15% 20%, rgba(46,169,111,0.2), transparent 46%), radial-gradient(circle at 82% 0%, rgba(249,180,70,0.2), transparent 40%), linear-gradient(170deg, #0f1713, #0a1310 52%, #111a15)"
      }
    }
  },
  plugins: []
};
