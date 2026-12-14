/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        teal:  { 50:"#f0fdfa",100:"#ccfbf1",200:"#99f6e4",300:"#5eead4",400:"#2dd4bf",500:"#14b8a6",600:"#0d9488",700:"#0f766e",800:"#115e59",900:"#134e4a" },
        cyan:  { 50:"#ecfeff",100:"#cffafe",200:"#a5f3fc",300:"#67e8f9",400:"#22d3ee",500:"#06b6d4",600:"#0891b2",700:"#0e7490",800:"#155e75",900:"#164e63" },
        slate: { 50:"#f8fafc",100:"#f1f5f9",200:"#e2e8f0",300:"#cbd5e1",400:"#94a3b8",500:"#64748b",600:"#475569",700:"#334155",800:"#1e293b",900:"#0f172a" },
      },
      fontFamily: { sans: ["Inter","system-ui","-apple-system","sans-serif"] },
      borderRadius: { "2xl":"1rem","3xl":"1.5rem" },
      boxShadow: {
        card:      "0 1px 3px 0 rgba(0,0,0,.06),0 1px 2px -1px rgba(0,0,0,.04)",
        "card-hover":"0 4px 6px -1px rgba(0,0,0,.07),0 2px 4px -2px rgba(0,0,0,.05)",
        "card-lg": "0 10px 15px -3px rgba(0,0,0,.07),0 4px 6px -4px rgba(0,0,0,.04)",
        "inner-sm":"inset 0 1px 2px rgba(0,0,0,.06)",
      },
      animation: {
        "fade-in":   "fadeIn .3s ease",
        "slide-up":  "slideUp .35s ease",
        "slide-in":  "slideIn .25s ease",
        "pulse-slow":"pulse 3s ease-in-out infinite",
      },
      keyframes: {
        fadeIn:  { from:{opacity:0},            to:{opacity:1} },
        slideUp: { from:{opacity:0,transform:"translateY(12px)"}, to:{opacity:1,transform:"translateY(0)"} },
        slideIn: { from:{opacity:0,transform:"translateX(-8px)"}, to:{opacity:1,transform:"translateX(0)"} },
      },
    },
  },
  plugins: [],
};
