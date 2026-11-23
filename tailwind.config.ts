import type { Config } from 'tailwindcss';
import tailwindcssAnimate from 'tailwindcss-animate';

const config: Config = {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        heading: ['"Inter"', '"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: '#e18eb7',
          foreground: '#ffffff',
          50: '#fff4f8',
          100: '#fde8f1',
          200: '#fbd1e4',
          300: '#f5adc9',
          400: '#e18eb7',
          500: '#d66ba0',
          600: '#be4f86',
        },
        accent: {
          DEFAULT: '#c99bdf',
          foreground: '#ffffff',
          50: '#f8f2fc',
          100: '#f0e2f9',
          200: '#e0c5f2',
          400: '#c99bdf',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: {
        soft: '0 4px 20px -4px rgba(225, 142, 183, 0.14)',
        'soft-lg': '0 10px 30px -8px rgba(225, 142, 183, 0.22)',
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
