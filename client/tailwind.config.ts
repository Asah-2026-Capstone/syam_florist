import type { Config } from 'tailwindcss'
import animate from 'tailwindcss-animate'

// Token warna dan tipografi: PRD Bab 4 + docs/DESIGN-SYSTEM.md.
// Bila keduanya berbeda, nilai PRD yang dipakai (teks utama, teks sekunder, garis, warna status, ukuran body 16px).
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Palet merek: marun anggur, krem, dan emas dari logo segel
        primary: { DEFAULT: '#5C2D35', container: '#4A2229', fixed: '#F5E5C6' },
        'on-primary': { DEFAULT: '#FEF2E2', container: '#D9B9A9' },
        secondary: { DEFAULT: '#8E4452', hover: '#7A3846', container: '#F5E5C6', fixed: '#F3DFAA' },
        'on-secondary': { DEFAULT: '#FEF2E2', container: '#5C2D35' },
        gold: { DEFAULT: '#B8903F', light: '#F3DFAA', pale: '#F5E5C6', deep: '#86621F' },
        background: '#FEF2E2',
        surface: {
          DEFAULT: '#FEF2E2',
          'container-lowest': '#FFFAF3',
          'container-low': '#FBEDD8',
          container: '#F5E5C6',
          'container-high': '#F0DDBC',
          'container-highest': '#E9D3AE',
        },
        'on-surface': { DEFAULT: '#3B1E24', variant: '#6E5550' },
        outline: { DEFAULT: '#8C7268', variant: '#E9D5B5' },
        available: '#3F6B4E',
        soldout: '#A23E2E',
        dp: '#9A6B12',
        lunas: { DEFAULT: '#3B1E24', container: '#E3EDE6' },
        success: { DEFAULT: '#1E6B3A', container: '#D7F0DD' },
        warning: { DEFAULT: '#7A5300', container: '#FCE8B8' },
        error: { DEFAULT: '#A23E2E', container: '#FBE3DE' },
        info: { DEFAULT: '#1F5C7A', container: '#D6EBF5' },
        whatsapp: '#25D366',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        body: ['Manrope', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // Cormorant bermata-x kecil, jadi ukuran judul dinaikkan agar bobot visualnya setara
        'display-xl': ['84px', { lineHeight: '84px', letterSpacing: '-0.02em', fontWeight: '600' }],
        'display-lg': ['64px', { lineHeight: '68px', letterSpacing: '-0.015em', fontWeight: '600' }],
        'display-md': ['46px', { lineHeight: '52px', letterSpacing: '-0.01em', fontWeight: '600' }],
        'headline-lg': ['40px', { lineHeight: '46px', letterSpacing: '-0.005em', fontWeight: '600' }],
        'headline-md': ['30px', { lineHeight: '36px', letterSpacing: '0', fontWeight: '600' }],
        'headline-sm': ['23px', { lineHeight: '30px', letterSpacing: '0', fontWeight: '600' }],
        'title-md': ['16px', { lineHeight: '24px', letterSpacing: '0', fontWeight: '700' }],
        'body-lg': ['18px', { lineHeight: '29px', letterSpacing: '0', fontWeight: '400' }],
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
        'space-2xl': '6rem',
      },
      borderRadius: { arch: '999px 999px 1.25rem 1.25rem' },
      maxWidth: { container: '1280px' },
      boxShadow: {
        header: '0 1px 12px rgba(92,45,53,.05)',
        card: '0 2px 10px rgba(92,45,53,.06)',
        'card-hover': '0 12px 28px rgba(92,45,53,.12)',
        bar: '0 -4px 24px rgba(92,45,53,.08)',
        overlay: '0 20px 48px rgba(59,30,36,.22)',
        selected: 'inset 0 0 0 2px #8E4452',
      },
      transitionTimingFunction: { standard: 'cubic-bezier(.2,0,0,1)', spring: 'cubic-bezier(.34,1.56,.64,1)' },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'rise-in': {
          from: { opacity: '0', transform: 'translateY(28px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'seal-in': {
          '0%': { opacity: '0', transform: 'rotate(-120deg) scale(.6)' },
          '70%': { opacity: '1', transform: 'rotate(8deg) scale(1.03)' },
          '100%': { opacity: '1', transform: 'rotate(0) scale(1)' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-120%) rotate(18deg)' },
          '100%': { transform: 'translateX(220%) rotate(18deg)' },
        },
        'arch-reveal': {
          from: { clipPath: 'inset(100% 0 0 0)' },
          to: { clipPath: 'inset(0 0 0 0)' },
        },
        bloom: {
          '0%': { opacity: '0', transform: 'scale(.2) rotate(-25deg)' },
          '70%': { opacity: '1', transform: 'scale(1.12) rotate(4deg)' },
          '100%': { opacity: '1', transform: 'scale(1) rotate(0)' },
        },
        sway: {
          '0%,100%': { transform: 'rotate(-1.5deg)' },
          '50%': { transform: 'rotate(1.5deg)' },
        },
        pop: {
          '0%': { transform: 'scale(1)' },
          '40%': { transform: 'scale(.94)' },
          '100%': { transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 300ms cubic-bezier(.2,0,0,1) both',
        'rise-in': 'rise-in 800ms cubic-bezier(.2,0,0,1) both',
        'seal-in': 'seal-in 1100ms cubic-bezier(.2,0,0,1) both',
        shimmer: 'shimmer 1400ms cubic-bezier(.4,0,.2,1) both',
        'arch-reveal': 'arch-reveal 1000ms cubic-bezier(.7,0,.2,1) both',
        bloom: 'bloom 520ms cubic-bezier(.2,0,0,1) both',
        sway: 'sway 6s ease-in-out infinite',
        pop: 'pop 260ms cubic-bezier(.2,0,0,1)',
      },
    },
  },
  plugins: [animate],
} satisfies Config
