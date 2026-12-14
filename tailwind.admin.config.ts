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
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [require('@tailwindcss/forms')({ strategy: 'class' })],
}

export default config
