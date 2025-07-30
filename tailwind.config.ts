
import type { Config } from "tailwindcss";

export default {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
		"./index.html",
		"./src/**/*.{js,ts,jsx,tsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: '2rem',
			screens: {
				'2xl': '1400px'
			}
		},
		extend: {
			fontFamily: {
				sans: ['Wix Madefor Text', 'ui-sans-serif', 'system-ui', 'sans-serif'],
			},
			colors: {
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				// Professional SaaS Design Tokens
				'bg-primary': 'hsl(0 0% 6%)', // #0F0F0F
				'bg-secondary': 'hsl(0 0% 10%)', // #1A1A1A
				'bg-tertiary': 'hsl(0 0% 15%)', // #262626
				'text-primary': 'hsl(0 0% 100%)', // #FFFFFF
				'text-secondary': 'hsl(0 0% 64%)', // #A3A3A3
				'text-muted': 'hsl(0 0% 45%)', // #737373
				'accent-success': 'hsl(142 71% 45%)', // #22C55E
				'accent-warning': 'hsl(38 92% 50%)', // #F59E0B
				'accent-info': 'hsl(217 91% 60%)', // #3B82F6
				// Add Slate color palette for better backgrounds (HSL values)
				slate: {
					50: 'hsl(210 40% 98%)',
					100: 'hsl(210 40% 96%)',
					200: 'hsl(214 32% 91%)',
					300: 'hsl(213 27% 84%)',
					400: 'hsl(215 20% 65%)',
					500: 'hsl(215 16% 47%)',
					600: 'hsl(215 19% 35%)',
					700: 'hsl(215 25% 27%)',
					800: 'hsl(217 33% 17%)',
					900: 'hsl(222 84% 5%)',
				},
				// Add Blue color palette (HSL values)
				blue: {
					50: 'hsl(214 100% 97%)',
					100: 'hsl(214 95% 93%)',
					200: 'hsl(213 97% 87%)',
					300: 'hsl(212 96% 78%)',
					400: 'hsl(213 94% 68%)',
					500: 'hsl(217 91% 60%)',
					600: 'hsl(221 83% 53%)',
					700: 'hsl(224 76% 48%)',
					800: 'hsl(226 71% 40%)',
					900: 'hsl(224 64% 33%)',
				},
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))'
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))'
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
				},
				sidebar: {
					DEFAULT: 'hsl(var(--sidebar-background))',
					foreground: 'hsl(var(--sidebar-foreground))',
					primary: 'hsl(var(--sidebar-primary))',
					'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
					accent: 'hsl(var(--sidebar-accent))',
					'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
					border: 'hsl(var(--sidebar-border))',
					ring: 'hsl(var(--sidebar-ring))'
				}
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)'
			},
			keyframes: {
				'accordion-down': {
					from: {
						height: '0'
					},
					to: {
						height: 'var(--radix-accordion-content-height)'
					}
				},
				'accordion-up': {
					from: {
						height: 'var(--radix-accordion-content-height)'
					},
					to: {
						height: '0'
					}
				},
				shimmer: {
					'0%': {
						transform: 'translateX(-100%) skewX(-12deg)'
					},
					'100%': {
						transform: 'translateX(200%) skewX(-12deg)'
					}
				},
				'fade-in': {
					'0%': {
						opacity: '0',
						transform: 'translateY(10px)'
					},
					'100%': {
						opacity: '1',
						transform: 'translateY(0)'
					}
				},
				'scale-in': {
					'0%': {
						transform: 'scale(0.95)',
						opacity: '0'
					},
					'100%': {
						transform: 'scale(1)',
						opacity: '1'
					}
				},
				'flow-right': {
					'0%': {
						transform: 'translateX(-100%)',
						opacity: '0'
					},
					'50%': {
						opacity: '1'
					},
					'100%': {
						transform: 'translateX(400%)',
						opacity: '0'
					}
				},
				'slide-in-right': {
					'0%': {
						transform: 'translateX(100%)',
						opacity: '0'
					},
					'100%': {
						transform: 'translateX(0)',
						opacity: '1'
					}
				},
				'slide-in-bottom': {
					'0%': {
						transform: 'translateY(100%) translateX(-50%)',
						opacity: '0'
					},
					'100%': {
						transform: 'translateY(0) translateX(-50%)',
						opacity: '1'
					}
				}
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out',
				'shimmer': 'shimmer 1.5s ease-in-out infinite',
				'fade-in': 'fade-in 0.3s ease-out',
				'scale-in': 'scale-in 0.2s ease-out',
				'flow-right': 'flow-right 2s ease-in-out infinite',
				'slide-in-right': 'slide-in-right 0.3s ease-out',
				'slide-in-bottom': 'slide-in-bottom 0.3s ease-out'
			},
			animationDelay: {
				'300': '300ms',
				'600': '600ms'
			},
			screens: {
				'xs': '475px',
				'3xl': '1600px',
				'4xl': '1920px',
				'5xl': '2560px',
			}
		}
	},
	plugins: [require("tailwindcss-animate")],
} satisfies Config;
