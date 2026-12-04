/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Identité visuelle Decathlon Smart Sport
        deca: {
          blue: '#0082C3',      // bleu Decathlon
          deep: '#003B5C',      // bleu profond
          ocean: '#0A6E9E',     // bleu océan
          foam: '#E6F4FB',      // écume / fonds clairs
          navy: '#04263A',      // fond sombre
          sand: '#F5F7F9'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif']
      },
      boxShadow: {
        card: '0 4px 20px -6px rgba(0, 59, 92, 0.15)',
        'card-hover': '0 12px 32px -8px rgba(0, 59, 92, 0.28)'
      },
      backgroundImage: {
        'ocean-gradient': 'linear-gradient(135deg, #003B5C 0%, #0A6E9E 55%, #0082C3 100%)',
        'surf-overlay': 'linear-gradient(180deg, rgba(0,38,58,0.15) 0%, rgba(0,38,58,0.75) 100%)'
      },
      keyframes: {
        floaty: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' }
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' }
        }
      },
      animation: {
        floaty: 'floaty 4s ease-in-out infinite',
        shimmer: 'shimmer 1.6s infinite'
      }
    }
  },
  plugins: []
};
