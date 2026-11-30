import React from 'react';

interface BrandMarkProps {
  collapsed?: boolean;
}

export function BrandMark({ collapsed = false }: BrandMarkProps) {
  return (
    <div className="flex items-center gap-3 min-w-0 group">
      <div
        className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-gradient-to-b from-[#172C42] to-[#111E33] border border-[#12B8A6]/35 text-[#2DD4BF] shadow-[0_0_18px_-4px_rgba(18,184,166,0.45)] transition-all duration-200 group-hover:border-[#12B8A6]/60 group-hover:shadow-[0_0_22px_-3px_rgba(18,184,166,0.6)]"
        aria-hidden="true"
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M5 4.5H13.5C16.2614 4.5 18.5 6.73858 18.5 9.5C18.5 10.95 17.88 12.25 16.9 13.16C18.45 13.94 19.5 15.54 19.5 17.4C19.5 20.05 17.35 22.2 14.7 22.2H5V4.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 9H13.2C14.1 9 14.8 9.7 14.8 10.6C14.8 11.5 14.1 12.2 13.2 12.2H9.5V9Z"
            fill="#7C6CF2"
            fillOpacity="0.45"
          />
          <path
            d="M9.5 14.8H14.2C15.2 14.8 16 15.6 16 16.6C16 17.6 15.2 18.4 14.2 18.4H9.5V14.8Z"
            fill="currentColor"
          />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <div className="font-display text-[13px] font-bold tracking-[0.07em] text-[#F1F5F9] whitespace-nowrap">
            BRELTZ INTELLIGENCE
          </div>
          <div className="mt-0.5 text-[10.5px] font-normal tracking-[-0.01em] text-[#8DA0BC] whitespace-nowrap">
            Returns Intelligence &amp; Growth Optimisation
          </div>
        </div>
      )}
    </div>
  );
}
