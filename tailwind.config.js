/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          DEFAULT: '#F8F3E9',
          linen: '#F1ECE0',
          alabaster: '#F4EFE9',
          border: '#DDD4C3',
        },
        forest: {
          DEFAULT: '#234B3C',
          deep: '#182E25',
          hover: '#1B3B2F',
          muted: '#3F5C50',
          subtle: '#4D665B',
        },
        eucalyptus: {
          DEFAULT: '#789B83',
          wash: '#EBF2ED',
          input: '#64846F',
        },
        pistachio: {
          DEFAULT: '#C8D9A9',
          wash: '#E9F0DF',
          ink: '#1E4234',
        },
        terracotta: {
          DEFAULT: '#D98268',
          wash: '#F8ECE9',
          cta: '#9C4931',
          hover: '#823B26',
          ink: '#8F3F29',
          border: '#CFA090',
        },
        rose: {
          DEFAULT: '#E9B9B8',
          wash: '#F7E8E7',
          ink: '#7D383B',
          border: '#D7A3A2',
        },
        lavender: {
          DEFAULT: '#BDB1D5',
          wash: '#F1ECF6',
          cta: '#534378',
          hover: '#433563',
          ink: '#4A3C6B',
          border: '#A799C4',
        },
        butter: {
          DEFAULT: '#EBD58D',
          wash: '#FAF3DA',
          ink: '#524314',
          border: '#D6BE71',
        },
      },
      fontFamily: {
        sans: [
          'Plus Jakarta Sans',
          'Segoe UI',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
        serif: ['Fraunces', 'Georgia', 'serif'],
      },
      boxShadow: {
        editorial: '0 10px 30px -12px rgba(24, 46, 37, 0.10)',
        card: '0 2px 12px -4px rgba(24, 46, 37, 0.07)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.25rem',
        '3xl': '1.625rem',
      },
    },
  },
  plugins: [],
};
