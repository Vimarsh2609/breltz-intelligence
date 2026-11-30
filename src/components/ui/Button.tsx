import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#12B8A6] text-[#051417] font-semibold border border-[#2DD4BF]/50 hover:bg-[#19CCB8] hover:shadow-[0_0_20px_-4px_rgba(18,184,166,0.55)] active:scale-[0.985] focus-visible:ring-[#12B8A6]',
  secondary:
    'bg-[#17243A] text-[#E2E8F0] font-medium border border-[#94B3DB]/18 hover:bg-[#1D2B42] hover:text-[#F1F5F9] hover:border-[#94B3DB]/32 active:scale-[0.985] focus-visible:ring-[#12B8A6]',
  ghost:
    'bg-transparent text-[#A8B6CC] font-medium border border-transparent hover:bg-[#1D2B42]/70 hover:text-[#F1F5F9] active:scale-[0.985] focus-visible:ring-[#12B8A6]',
  danger:
    'bg-[#2A1620] text-[#FCA5A5] font-medium border border-[#F87171]/30 hover:bg-[#381B29] hover:border-[#F87171]/50 active:scale-[0.985] focus-visible:ring-[#F87171]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-4 text-[13px] gap-2',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  leftIcon,
  rightIcon,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-md whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1220] disabled:opacity-45 disabled:pointer-events-none cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {leftIcon && <span className="shrink-0 inline-flex items-center">{leftIcon}</span>}
      <span>{children}</span>
      {rightIcon && <span className="shrink-0 inline-flex items-center">{rightIcon}</span>}
    </button>
  );
}
