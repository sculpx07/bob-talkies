import type { Config } from 'tailwindcss'

/**
 * Tailwind config for the admin panel only (used by src/admin/styles/admin.css via @config).
 * It scans admin files only, so the admin CSS carries no customer-site styles and vice versa.
 */
const config: Config = {
  darkMode: 'class',
  content: ['./admin/index.html', './src/admin/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(20, 19, 24, 0.04), 0 1px 1px rgba(20, 19, 24, 0.02)',
        elevated: '0 12px 32px -12px rgba(20, 19, 24, 0.14), 0 2px 6px rgba(20, 19, 24, 0.04)',
      },
      animation: {
        'fade-in': 'fadeIn 0.15s ease-out',
        'slide-up': 'slideUp 0.2s ease-out',
        'fade-out': 'fadeOut 0.25s ease-in forwards',
        'drawer-in-right': 'drawerInRight 0.42s cubic-bezier(0.22,1,0.36,1)',
        'drawer-out-right': 'drawerOutRight 0.28s cubic-bezier(0.4,0,1,1) forwards',
        'drawer-in-left': 'drawerInLeft 0.42s cubic-bezier(0.22,1,0.36,1)',
        'drawer-out-left': 'drawerOutLeft 0.28s cubic-bezier(0.4,0,1,1) forwards',
        'grad-flow': 'gradFlow 4s ease-in-out infinite',
        'step-num': 'stepPop 0.5s cubic-bezier(0.34,1.56,0.64,1) both, stepFlow 4s ease-in-out 0.5s infinite',
      },
      keyframes: {
        fadeOut: { '0%': { opacity: '1' }, '100%': { opacity: '0' } },
        drawerInRight: { '0%': { transform: 'translateX(100%)', opacity: '0.6' }, '100%': { transform: 'translateX(0)', opacity: '1' } },
        drawerOutRight: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(100%)' } },
        drawerInLeft: { '0%': { transform: 'translateX(-100%)', opacity: '0.6' }, '100%': { transform: 'translateX(0)', opacity: '1' } },
        drawerOutLeft: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-100%)' } },
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        stepPop: { '0%': { opacity: '0', transform: 'scale(0.4) translateY(10px)' }, '100%': { opacity: '1', transform: 'scale(1) translateY(0)' } },
        stepFlow: { '0%,100%': { backgroundPosition: '0% 50%', transform: 'translateY(0)' }, '50%': { backgroundPosition: '100% 50%', transform: 'translateY(-3px)' } },
        gradFlow: { '0%,100%': { backgroundPosition: '0% 50%' }, '50%': { backgroundPosition: '100% 50%' } },
        slideUp: { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [require('@tailwindcss/forms')({ strategy: 'class' })],
}

export default config
