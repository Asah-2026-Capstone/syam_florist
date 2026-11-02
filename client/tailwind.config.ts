import type { Config } from 'tailwindcss'
import animate from 'tailwindcss-animate'

// Token warna dan tipografi: PRD Bab 4 + docs/DESIGN-SYSTEM.md.
// Bila keduanya berbeda, nilai PRD yang dipakai (teks utama, teks sekunder, garis, warna status, ukuran body 16px).
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#0E1E15', container: '#233329', fixed: '#D4E7D8' },
        'on-primary': { DEFAULT: '#FCF9F3', container: '#899C8E' },
        secondary: { DEFAULT: '#845147', hover: '#6F4239', container: '#FFBCAF', fixed: '#FFDAD3' },
        'on-secondary': { DEFAULT: '#FFFFFF', container: '#7A4940' },
        background: '#FCF9F3',
        surface: {
          DEFAULT: '#FCF9F3',
          'container-lowest': '#FFFFFF',
          'container-low': '#F6F3ED',
          container: '#F0EEE8',
          'container-high': '#EBE8E2',
          'container-highest': '#E5E2DC',
        },
        'on-surface': { DEFAULT: '#0E1E15', variant: '#5A665F' },
        outline: { DEFAULT: '#737873', variant: '#E8E1D5' },
        // Warna status PRD Bab 4
        available: '#3F6B4E',
        soldout: '#A23E2E',
        dp: '#B7862B',
        lunas: { DEFAULT: '#0E1E15', container: '#E3EDE6' },
        // Warna semantik DESIGN-SYSTEM untuk status lain
        success: { DEFAULT: '#1E6B3A', container: '#D7F0DD' },
        warning: { DEFAULT: '#7A5300', container: '#FCE8B8' },
        error: { DEFAULT: '#A23E2E', container: '#FBE3DE' },
        info: { DEFAULT: '#1F5C7A', container: '#D6EBF5' },
        whatsapp: '#25D366',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body: ['Manrope', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'display-lg': ['56px', { lineHeight: '64px', letterSpacing: '-0.02em', fontWeight: '600' }],
        'display-md': ['40px', { lineHeight: '48px', letterSpacing: '-0.015em', fontWeight: '600' }],
        'headline-lg': ['34px', { lineHeight: '44px', letterSpacing: '-0.01em', fontWeight: '600' }],
        'headline-md': ['26px', { lineHeight: '34px', letterSpacing: '0', fontWeight: '600' }],
        'headline-sm': ['20px', { lineHeight: '28px', letterSpacing: '0.005em', fontWeight: '600' }],
        'title-md': ['16px', { lineHeight: '24px', letterSpacing: '0', fontWeight: '700' }],
        'body-lg': ['18px', { lineHeight: '28px', letterSpacing: '0', fontWeight: '400' }],
        'body-md': ['16px', { lineHeight: '26px', letterSpacing: '0.005em', fontWeight: '400' }],
        'body-sm': ['14px', { lineHeight: '20px', letterSpacing: '0.01em', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.02em', fontWeight: '700' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.04em', fontWeight: '700' }],
        'label-sm': ['11px', { lineHeight: '14px', letterSpacing: '0.12em', fontWeight: '700' }],
      },
      spacing: {
        'space-xs': '0.375rem',
        'space-sm': '0.75rem',
        'space-md': '1.25rem',
        'space-lg': '2rem',
        'space-xl': '3.5rem',
      },
      maxWidth: { container: '1280px' },
      boxShadow: {
        header: '0 1px 12px rgba(35,51,41,.04)',
        card: '0 2px 8px rgba(35,51,41,.06)',
        'card-hover': '0 8px 24px rgba(35,51,41,.10)',
        bar: '0 -4px 24px rgba(35,51,41,.08)',
        overlay: '0 20px 48px rgba(14,30,21,.18)',
        selected: 'inset 0 0 0 2px #845147',
      },
      transitionTimingFunction: { standard: 'cubic-bezier(.2,0,0,1)' },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 300ms cubic-bezier(.2,0,0,1) both',
      },
    },
  },
  plugins: [animate],
} satisfies Config
