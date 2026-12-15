/*
 * The booking pages' "glass" look: the wine glass step cards (.book-glass) and summary cards
 * (.bk-glass-card), which also turn the shared steps' light text and inputs into the glass style.
 * Used by /book and /book/package/:id (moved here unchanged from BookPage).
 */
export const BOOKING_GLASS_CSS = `
        /* step card: dark wine glass like the home cards; dark text inside flips to light, inputs stay white */
        .book-glass {
          background: linear-gradient(160deg, rgba(255,255,255,0.14) 0%, rgba(135,0,79,0.30) 45%, rgba(59,0,42,0.42) 100%);
          -webkit-backdrop-filter: blur(14px) saturate(140%); backdrop-filter: blur(14px) saturate(140%);
          box-shadow: 0 12px 34px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.3);
        }
        .book-glass, .book-glass * { color: rgba(255,255,255,0.92); }
        .book-glass :is(h1,h2,h3,h4,strong,legend) { color: #fff; }
        .book-glass [class*="text-[#8b1a3a]"], .book-glass [class*="text-[#c0125a]"], .book-glass [class*="text-[#c2255c]"], .book-glass [class*="text-[#a81a3a]"] { color: #F5C76A !important; }
        .book-glass [class*="bg-white"], .book-glass [class*="bg-white"] *, .book-glass input, .book-glass textarea, .book-glass select, .book-glass [class*="bg-[#fff"], .book-glass [class*="bg-[#fff"] *, .book-glass [class*="bg-[#fdf"], .book-glass [class*="bg-[#fdf"] *, .book-glass [class*="bg-[#faf"], .book-glass [class*="bg-[#faf"] *, .book-glass [class*="bg-[linear-gradient(135deg,#faf"], .book-glass [class*="bg-[linear-gradient(135deg,#faf"] * { color: #3d0a24 !important; }
        .book-glass [class*="bg-white"] [class*="text-[#8b1a3a]"], .book-glass [class*="bg-white"] [class*="text-[#c2255c]"], .book-glass [class*="bg-[#fdf"] [class*="text-[#8b1a3a]"] { color: #8b1a3a !important; }
        .book-glass [class*="bg-[#fce8f0]"], .book-glass [class*="bg-[#fff6f9]"] { background: rgba(255,255,255,0.12) !important; }
        /* glass inputs */
        .book-glass input, .book-glass textarea, .book-glass select, .book-glass [class*="inline-flex"][class*="bg-white"][class*="ring-1"] {
          background: rgba(255,255,255,0.12) !important;
          -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
          border: 0 !important;
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.18) !important;
          color: #fff !important;
        }
        .book-glass [class*="inline-flex"][class*="bg-white"][class*="ring-1"], .book-glass [class*="inline-flex"][class*="bg-white"][class*="ring-1"] * { color: #fff !important; }
        .book-glass input:focus, .book-glass textarea:focus, .book-glass select:focus { border-color: #F5C76A !important; box-shadow: 0 0 0 2px rgba(245,199,106,0.3) !important; outline: none; }
        .book-glass :is(div,section,form,label) :is(input,textarea,select):not([type="checkbox"]):not([type="radio"]) { color: #fff !important; }
        .book-glass [class*="bg-white"]:not([class*="inline-flex"]) input, .book-glass [class*="bg-[#fff"] input { background: transparent !important; border: 0 !important; box-shadow: none !important; backdrop-filter: none; color: #3d0a24 !important; }
        .book-glass [class*="bg-white"]:not([class*="inline-flex"]) input::placeholder, .book-glass [class*="bg-[#fff"] input::placeholder { color: #9a85b0 !important; }
        /* coupon box, code field, popular chips, terms row: same glass */
        .book-glass [class*="bg-white/85"], .book-glass [class*="bg-[#fdf6ff]"], .book-glass [class*="bg-white"][class*="border-dashed"] {
          background: rgba(255,255,255,0.10) !important;
          -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.18) !important;
          --tw-ring-shadow: 0 0 #0000 !important;
        }
        .book-glass [class*="border-dashed"] { border-color: rgba(245,199,106,0.55) !important; }
        .book-glass [class*="bg-white/85"] *, .book-glass [class*="bg-[#fdf6ff]"] *, .book-glass [class*="border-dashed"] { color: #fff !important; }
        .book-glass [class*="bg-white/85"] [class*="text-[#8b1a3a]"], .book-glass [class*="bg-white/85"] [class*="font-mono"][class*="text-[#8b1a3a]"] { color: #F5C76A !important; }
        .book-glass [class*="bg-white/85"] input { background: transparent !important; backdrop-filter: none; border: 0 !important; box-shadow: none !important; color: #fff !important; }
        .book-glass [class*="bg-white/85"] input::placeholder { color: rgba(255,255,255,0.5) !important; }
        .book-glass [class*="bg-white/85"] button[class*="bg-[#5c1535]"] { background: linear-gradient(135deg,#f5d7a1,#c9933a) !important; color: #3d0a24 !important; }
        .book-glass [class*="bg-white/85"] button[class*="bg-[#5c1535]"] * { color: #3d0a24 !important; }
        .book-glass [class*="bg-[#fdf6ff]"] a[class][class*="font-semibold"][class*="text-[#8b1a3a]"], .book-glass [class*="bg-[#fdf6ff]"] a[class][class*="text-"], .book-glass [class*="bg-[#fdf6ff]"] a[class][class*="text-"] * { color: #F5C76A !important; }
        .book-glass [class*="bg-[#fdf6ff]"] input[type="checkbox"] { accent-color: #F5C76A; }
        .book-glass [class*="bg-white/85"] button[class*="bg-[#5c1535]"]:disabled { opacity: 0.7; }
        /* OTP pill: glass, visible digits */
        .book-glass [class*="rounded-full"][class*="bg-white"][class*="p-1.5"] { background: rgba(255,255,255,0.12) !important; backdrop-filter: blur(10px); box-shadow: inset 0 1px 0 rgba(255,255,255,0.2) !important; }
        .book-glass input[aria-label="OTP"] { color: #fff !important; background: transparent !important; border: 0 !important; box-shadow: none !important; backdrop-filter: none; -webkit-text-fill-color: #fff; }
        .book-glass input[aria-label="OTP"]::placeholder { color: rgba(255,255,255,0.45) !important; -webkit-text-fill-color: rgba(255,255,255,0.45); }
        .book-glass [class*="bg-emerald-400/20"], .book-glass [class*="bg-emerald-400/20"] * { color: #a7f3d0 !important; }
        /* review + price summary cards: glass */
        .bk-glass-card { background: linear-gradient(160deg, rgba(255,255,255,0.14) 0%, rgba(135,0,79,0.30) 45%, rgba(59,0,42,0.42) 100%); -webkit-backdrop-filter: blur(14px) saturate(140%); backdrop-filter: blur(14px) saturate(140%); box-shadow: 0 12px 34px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.3); }
        .bk-glass-card, .bk-glass-card * { color: rgba(255,255,255,0.92); }
        .bk-glass-card [class*="bg-[#f6e6ef]"], .bk-glass-card [class*="bg-[#fff1d6]"], .bk-glass-card [class*="bg-[#fce8f0]"] { background: rgba(255,255,255,0.12) !important; }
        .bk-glass-card [class*="bg-[#f6e6ef]"] { color: #F5C76A !important; }
        .bk-glass-card [class*="bg-clip-text"] { background-image: linear-gradient(135deg,#f5d7a1,#e0a94a 55%,#c9933a) !important; -webkit-text-fill-color: transparent; color: transparent !important; }
        .bk-glass-card [class*="text-[#8b1a3a]"], .bk-glass-card [class*="text-[#8f6420]"] { color: #F5C76A !important; }
        .bk-glass-card [class*="border-dashed"] { border-color: rgba(255,255,255,0.3) !important; }
        .book-glass select option { color: #3d0a24; background: #fff; }
        .book-glass input[type="checkbox"], .book-glass input[type="radio"] { backdrop-filter: none; }
        .book-glass input::placeholder, .book-glass textarea::placeholder { color: rgba(255,255,255,0.55) !important; }
      `
