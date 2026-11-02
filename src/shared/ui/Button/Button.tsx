import { forwardRef, type ButtonHTMLAttributes } from 'react'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  secondary?: boolean
}

/** Shared Djua action button. It preserves the existing global CSS hooks. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ secondary = false, className = '', onClick, type, ...props }, ref) {
  return (
    <button
      {...props}
      ref={ref}
      type={type ?? (onClick ? 'button' : undefined)}
      onClick={onClick}
      className={['button', secondary && 'secondary', className].filter(Boolean).join(' ')}
    />
  )
})
