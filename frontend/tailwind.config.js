/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        kid: ['"Baloo 2"', '"Nunito"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '"Noto Sans"', '"Noto Sans Devanagari"', '"Noto Sans Kannada"', '"Noto Sans Telugu"', '"Noto Sans Tamil"', '"Noto Sans Bengali"', 'sans-serif'],
      },
      colors: {
        leaf: { 50: '#f0faf1', 100: '#d9f2dc', 200: '#b4e5ba', 300: '#82d28d', 400: '#4fb95f', 500: '#2f9e44', 600: '#237f36', 700: '#1f642d', 800: '#1d4f27', 900: '#194122' },
        mango: { 50: '#fff9eb', 100: '#ffefc6', 200: '#ffdd88', 300: '#ffc844', 400: '#ffb41a', 500: '#f99a06', 600: '#dd7400', 700: '#b75004' },
        berry: { 400: '#ff6b9d', 500: '#f0447f', 600: '#d62468' },
        sky: { 400: '#4cc9f0', 500: '#1fb0e0' },
        ink: { 900: '#1b2a1f', 700: '#3a4a3f', 500: '#6a786e', 300: '#b8c2bb', 100: '#eef2ef' },
      },
      keyframes: {
        pop: { '0%': { transform: 'scale(.6)', opacity: 0 }, '70%': { transform: 'scale(1.08)' }, '100%': { transform: 'scale(1)', opacity: 1 } },
        fadeUp: { '0%': { transform: 'translateY(14px)', opacity: 0 }, '100%': { transform: 'translateY(0)', opacity: 1 } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-8px)' } },
        wiggle: { '0%,100%': { transform: 'rotate(-4deg)' }, '50%': { transform: 'rotate(4deg)' } },
        shake: { '0%,100%': { transform: 'translateX(0)' }, '25%': { transform: 'translateX(-6px)' }, '75%': { transform: 'translateX(6px)' } },
        confetti: { '0%': { transform: 'translateY(-20px) rotate(0)', opacity: 1 }, '100%': { transform: 'translateY(240px) rotate(540deg)', opacity: 0 } },
      },
      animation: {
        pop: 'pop .35s ease-out both',
        fadeUp: 'fadeUp .4s ease-out both',
        float: 'float 3.2s ease-in-out infinite',
        wiggle: 'wiggle .6s ease-in-out infinite',
        shake: 'shake .35s ease-in-out',
        confetti: 'confetti 1.6s ease-in forwards',
      },
    },
  },
  plugins: [],
};
