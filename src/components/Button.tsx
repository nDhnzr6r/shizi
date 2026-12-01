import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-ink text-paper border border-ink hover:bg-[#34302a] active:bg-ink',
  secondary: 'bg-surface text-ink border border-line hover:border-line-strong hover:bg-raise active:bg-sunk',
  ghost: 'bg-transparent text-ink2 border border-transparent hover:bg-raise hover:text-ink active:bg-sunk',
  danger: 'bg-transparent text-seal border border-transparent hover:bg-seal-soft active:bg-seal-soft',
}

const SIZES: Record<Size, string> = {
  sm: 'h-8 px-3 text-[13px] rounded-md gap-1.5',
  md: 'h-10 px-4 text-sm rounded-md gap-2',
  lg: 'h-12 px-7 text-[15px] rounded-md gap-2',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  children: ReactNode
}

export default function Button({ variant = 'secondary', size = 'md', className = '', children, ...rest }: Props) {
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex items-center justify-center font-medium transition-colors duration-150 select-none disabled:opacity-40 disabled:pointer-events-none ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    >
      {children}
    </button>
  )
}
