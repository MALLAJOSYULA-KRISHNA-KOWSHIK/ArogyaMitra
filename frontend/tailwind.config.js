/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Atkinson Hyperlegible', 'sans-serif'],
      },
      colors: {
        brand: {
          DEFAULT: '#0891B2', // Cyan-600 (Teal/Blue)
          hover: '#06b6d4',
        },
        primary: {
          DEFAULT: '#0891B2',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: '#38BDF8', // Sky-400
          foreground: '#0F172A',
        },
        accent: {
          DEFAULT: '#10B981', // Emerald-500
          foreground: '#FFFFFF',
        },
        background: '#F8FAFC', // slate-50 (Clean light background)
        foreground: '#0F172A', // slate-900
        card: {
          DEFAULT: '#FFFFFF',
          foreground: '#0F172A',
        },
        muted: {
          DEFAULT: '#F1F5F9', // slate-100
          foreground: '#64748B', // slate-500
        },
        border: '#E2E8F0', // slate-200
        destructive: {
          DEFAULT: '#EF4444',
          foreground: '#FFFFFF',
        },
        ring: '#0891B2',
      },
      boxShadow: {
        'soft': '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
        'soft-inner': 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.03)',
      }
    },
  },
  plugins: [],
}
