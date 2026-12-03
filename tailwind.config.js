/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{vue,js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Palette neutre et discrète — DDEMP Ouémé
        background: '#F7F8FA',
        surface: '#FFFFFF',
        'text-primary': '#263445',
        'text-secondary': '#64748B',
        border: '#E2E8F0',
        'background-secondary': '#F1F4F7',
        // Couleur principale des actions
        primary: '#55758F',
        'primary-hover': '#45647E',
        // États fonctionnels (utilisés uniquement avec signification)
        success: '#2E7D5B',
        'success-bg': '#E9F2EC',
        warning: '#C07A2E',
        'warning-bg': '#FBF3E4',
        error: '#B34040',
        'error-bg': '#F7ECEC',
        info: '#4A7CA6',
        'info-bg': '#E8F0F6',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        base: ['1rem', { lineHeight: '1.6' }],        // 16px — texte courant
        label: ['1.0625rem', { lineHeight: '1.5' }],  // 17px — libellés champs
        secondary: ['0.9375rem', { lineHeight: '1.5' }], // 15px — texte secondaire
        'section-title': ['1.3125rem', { lineHeight: '1.4' }], // 21px — titres sections
        'page-title': ['1.5rem', { lineHeight: '1.3' }],     // 24px — titres pages
        'main-title': ['2rem', { lineHeight: '1.25' }],      // 32px — titres principaux
      },
      spacing: {
        3: '0.75rem',   // 12px
        4: '1rem',      // 16px
        5: '1.25rem',   // 20px
        6: '1.5rem',    // 24px
        8: '2rem',      // 32px
        10: '2.5rem',   // 40px
        12: '3rem',     // 48px
        16: '4rem',     // 64px
      },
      borderRadius: {
        md: '0.5rem',   // 8px
        lg: '0.75rem',  // 12px
      },
    },
  },
  plugins: [],
};
