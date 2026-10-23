/** @type {import('tailwindcss').Config} */

/* ═══════════════════════════════════════════════════════════════════════
   3. Les arrondis d'École vont changer
   Le global redéfinit ces classes. Comme le thème Tailwind est commun à
   toute l'app, École en hérite :

   | Classe dans École | Avant (défaut Tailwind) | Maintenant (global) |
   |-------------------|-------------------------|---------------------|
   | rounded-sm        | 2px                     | 3px                 |
   | rounded           | 4px                     | 6px                 |
   | rounded-md        | 6px                     | 8px                 |
   | rounded-lg        | 8px                     | 12px                |
   | rounded-xl        | 12px                    | 16px                |

   rounded-win (4px) et rounded-winLg (10px) ne changent pas.
   ═══════════════════════════════════════════════════════════════════════ */

module.exports = {
  darkMode: ['class', '[data-theme="never"]'],
  // Si module_ecole est HORS de src/, ajoute : './module_ecole/**/*.{js,ts,jsx,tsx}'
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // ─── Échelle "ink" : papier chaud → graphite ──────────────────────
        ink: {
          50: '#F6F5EE',
          100: '#EEEDE3',
          150: '#E5E3D6',
          200: '#D9D6C6',
          300: '#BFBBA8',
          400: '#928E7C',
          500: '#6A6657',
          600: '#494638',
          700: '#2F2D24',
          800: '#1C1B15',
          900: '#0F0E0A',
          950: '#06060422',
        },
        // ─── Jaune signature ──────────────────────────────────────────────
        accent: {
          50: '#FFF8D6',
          100: '#FFEFA8',
          200: '#FFE26B',
          300: '#FFD43B',
          400: '#F5C518',
          500: '#E0AE00',
          600: '#B88800',
          700: '#8A6500',
          800: '#5C4400',
        },
        success: '#2F7A4A',
        danger: '#A8323F',
        warn: '#B88800',
        paper: '#F6F5EE',

        /* ═══════════ MARKETPLACE EXTENSIONS ═══════════
           Ajouts issus de front_extension_last_v/tailwind.config.js.
           `paper` et `warn` ne sont PAS redéfinis ici (collision avec le
           logiciel) : ils sont rétablis dans .ext-scope côté index.css. */
        canvas: '#f2f2ef',
        ash: {
          50: '#f7f7f5',
          100: '#eeeeea',
          200: '#e0e0da',
          300: '#c7c7be',
          400: '#9d9d93',
          500: '#77776e',
          600: '#5a5a52',
          700: '#42423c',
          800: '#2f2f2c',
          900: '#1a1a18',
        },
        slateblue: {
          400: '#517687',
          500: '#3c5a6e',
          600: '#334c5d',
          700: '#2a3e4c',
        },
        collabo: {
          DEFAULT: '#ff6a2b',
          paper: '#f7f5fb',
          paperSoft: '#efecf8',
          ink: '#141330',
          flare: '#ff6a2b',
          beam: '#4d7cff',
          bloom: '#ff4fa3',
          pulse: '#12b8a6',
          sun: '#ffb020',
          violet: '#a855f7',
        },
        koodo: {
          DEFAULT: '#0ea5e9',
          sky: '#0ea5e9',
          skyDeep: '#0369a1',
          skyLight: '#38bdf8',
          aqua400: '#22d3ee',
          aqua500: '#06b6d4',
          mint: '#10b981',
          grape: '#8b5cf6',
          sun: '#f59e0b',
          coral: '#f43f5e',
          ink: '#08172b',
          inkSoft: '#475b73',
          inkMuted: '#8ba2ba',
        },
        interfacio: '#3c5a6e',
        fleet: {
          DEFAULT: '#7338e0',
          100: '#eeeaff',
          200: '#ded5ff',
          600: '#7338e0',
          800: '#4f249c',
          900: '#42217e',
          ink50: '#f7f7f9',
          ink900: '#1a1c24',
        },
        ok: '#3f7d58',
        bad: '#a3453d',

        // ── ÉCOLE (module_ecole) — préfixes win-* / state-*, aucune collision
        win: {
          canvas: '#EAEEF3',
          surface: '#FFFFFF',
          panel: '#F4F6F9',
          sunken: '#E7ECF2',
          border: '#DDE3EB',
          borderStrong: '#C6CFDB',
          text: '#1B2733',
          muted: '#5A6A7C',
          faint: '#8A97A6',
          accent: '#2B5797',
          accentHover: '#22477E',
          accentSoft: '#E3ECF9',
          chrome: '#1F3A5F',
          chromeSoft: '#4E617A',
        },
        state: {
          neutralBg: '#EFF2F6',
          neutralFg: '#4B5A6B',
          infoBg: '#E6F0FA',
          infoFg: '#1B5FA8',
          successBg: '#E6F4EA',
          successFg: '#1E7A3C',
          warnBg: '#FCF3DF',
          warnFg: '#8A6115',
          dangerBg: '#FBE9E9',
          dangerFg: '#B3261E',
        },
      },
      fontFamily: {
        display: ['"Instrument Serif"', 'Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        // Extensions (aucune collision)
        outfit: ['Outfit', 'system-ui', 'sans-serif'],
        jakarta: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        plex: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
        // ── ÉCOLE : pas de redéfinition de `sans` (géré dans ecole.css)
      },
      fontSize: {
        micro: ['10px', { lineHeight: '14px', letterSpacing: '0.14em' }],
        // ── ÉCOLE
        '2xs': ['11px', '15px'],
      },
      borderRadius: {
        sm: '3px',
        DEFAULT: '6px',
        md: '8px',
        lg: '12px',
        xl: '16px',
        // Extensions (xl / 2xl / 3xl restent ceux du logiciel → voir .ext-scope)
        '4xl': '2rem',
        card: '22px 22px 22px 5px',
        blob: '5px 22px 22px 22px',
        pin: '22px 22px 22px 5px',
        // ── ÉCOLE
        win: '4px',
        winLg: '10px',
      },
      maxWidth: {
        shell: '1240px',
      },
      boxShadow: {
        flat: '0 1px 0 0 rgb(15 14 10 / 0.06)',
        raise: '0 1px 0 0 rgb(15 14 10 / 0.04), 0 2px 4px -1px rgb(15 14 10 / 0.06), 0 4px 12px -2px rgb(15 14 10 / 0.05)',
        'raise-lg': '0 1px 0 0 rgb(15 14 10 / 0.04), 0 4px 8px -2px rgb(15 14 10 / 0.08), 0 12px 28px -6px rgb(15 14 10 / 0.10)',
        'inset-1': 'inset 0 1px 0 0 rgb(255 255 255 / 0.7), inset 0 -1px 0 0 rgb(15 14 10 / 0.04)',
        focus: '0 0 0 3px rgb(245 197 24 / 0.45)',
        'glow-y': '0 0 0 1px rgb(245 197 24 / 0.4), 0 4px 16px -2px rgb(245 197 24 / 0.35)',
        press: 'inset 0 2px 4px 0 rgb(15 14 10 / 0.08)',
        // Extensions
        soft: '0 1px 2px rgba(26,26,24,0.04), 0 8px 24px -12px rgba(26,26,24,0.12)',
        card: '0 1px 2px rgba(20,19,48,0.05), 0 8px 24px -12px rgba(20,19,48,0.16)',
        lift: '0 2px 4px rgba(26,26,24,0.04), 0 18px 40px -18px rgba(26,26,24,0.22)',
        glow: '0 10px 30px -12px rgba(14,165,233,0.45)',
        pop: '0 6px 18px -8px rgba(8,23,43,0.28)',
        ring: '0 0 0 4px rgba(115,56,224,0.18)',
        // ── ÉCOLE
        win: '0 1px 2px rgba(27, 39, 51, 0.06)',
        dock: '0 8px 24px rgba(27, 39, 51, 0.18)',
        flyout: '0 12px 32px rgba(27, 39, 51, 0.22)',
      },
      backgroundImage: {
        grain: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/></filter><rect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/></svg>\")",
        dotted: 'radial-gradient(rgb(15 14 10 / 0.08) 1px, transparent 1px)',
        'paper-fade': 'linear-gradient(180deg, #FBFAF3 0%, #F6F5EE 100%)',
        'accent-soft': 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
        // Extensions
        'sky-flow': 'linear-gradient(120deg, #0ea5e9 0%, #22d3ee 55%, #10b981 100%)',
        'sky-deep': 'linear-gradient(135deg, #0369a1 0%, #38bdf8 100%)',
      },
      backgroundSize: {
        'dot-12': '12px 12px',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: 0 },
          '100%': { opacity: 1 },
        },
        'slide-up': {
          '0%': { opacity: 0, transform: 'translateY(8px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
        'slide-in-l': {
          '0%': { opacity: 0, transform: 'translateX(-8px)' },
          '100%': { opacity: 1, transform: 'translateX(0)' },
        },
        'pulse-y': {
          '0%,100%': { boxShadow: '0 0 0 0 rgb(245 197 24 / 0.5)' },
          '50%': { boxShadow: '0 0 0 8px rgb(245 197 24 / 0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        // Extensions (shimmer non redéfini → voir .ext-scope)
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.85)', opacity: '0.7' },
          '100%': { transform: 'scale(1.6)', opacity: '0' },
        },
        'gradient-x': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        pop: {
          '0%': { transform: 'scale(0.92)', opacity: '0' },
          '70%': { transform: 'scale(1.03)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        sweep: {
          '0%': { transform: 'translateX(-120%)' },
          '100%': { transform: 'translateX(120%)' },
        },
        breathe: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.9' },
          '50%': { transform: 'scale(1.35)', opacity: '0.35' },
        },
      },
      animation: {
        'fade-in': 'fade-in 220ms ease-out both',
        'slide-up': 'slide-up 260ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-in-l': 'slide-in-l 260ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'pulse-y': 'pulse-y 2s ease-in-out infinite',
        shimmer: 'shimmer 2.4s linear infinite',
        // Extensions
        'fade-up': 'fade-up 0.4s cubic-bezier(0.22,1,0.36,1) both',
        float: 'float 6s ease-in-out infinite',
        'pulse-ring': 'pulse-ring 1.8s cubic-bezier(0.23,1,0.32,1) infinite',
        'gradient-x': 'gradient-x 6s ease-in-out infinite',
        pop: 'pop 0.35s cubic-bezier(0.23,1,0.32,1) both',
        sweep: 'sweep 1.4s cubic-bezier(0.23,1,0.32,1) infinite',
        breathe: 'breathe 2.4s cubic-bezier(0.23,1,0.32,1) infinite',
      },
    },
  },
  plugins: [],
};
