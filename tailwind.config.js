/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{vue,js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        ddemp: {
          bg: '#F7F8FA',
          surface: '#FFFFFF',
          text: '#263445',
          muted: '#64748B',
          border: '#E2E8F0',
          primary: '#55758F',
          primaryHover: '#45647E',
          subtle: '#F1F4F7',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
