/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  safelist: [
    "min-h-screen", "bg-gradient-to-br", "bg-gradient-to-r", "from-blue-100", "to-purple-200",
    "from-indigo-500", "to-purple-600", "bg-white/70", "backdrop-blur-md", "rounded-2xl",
    "shadow-xl", "p-8", "gap-6", "focus:ring-2", "focus:ring-indigo-400", "hover:scale-105",
    "transition", "rounded-lg", "p-3", "border", "border-slate-200", "border-rose-200",
    "text-slate-500", "text-slate-600", "text-slate-700", "text-slate-800", "text-slate-900",
    "text-white", "text-rose-700", "font-medium", "font-semibold", "disabled:opacity-60",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
