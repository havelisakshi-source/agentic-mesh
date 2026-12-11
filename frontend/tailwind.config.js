export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: 'rgb(var(--bg-main))',
          900: 'rgb(var(--bg-surface))',
          800: 'rgb(var(--bg-surface))',
        },
        violet: {
          200: 'rgb(var(--text-main))',
          300: 'rgb(var(--accent))',
          400: 'rgb(var(--accent))',
          500: 'rgb(var(--accent))',
          600: 'rgb(var(--accent))',
        },
        zinc: {
          100: 'rgb(var(--text-main))',
          200: 'rgb(var(--text-main))',
          400: 'rgb(var(--text-muted))',
          500: 'rgb(var(--text-muted))',
          600: 'rgb(var(--text-muted))',
        },
        amber: {
          300: 'rgb(var(--accent))',
          400: 'rgb(var(--accent))',
          500: 'rgb(var(--accent))',
        },
        emerald: {
          200: 'rgb(var(--accent))',
          400: 'rgb(var(--accent))',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}