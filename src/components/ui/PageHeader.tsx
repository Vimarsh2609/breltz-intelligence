import React from 'react';

interface PageHeaderProps {
  title: string;
  description: string;
  metaItems?: string[];
  actions?: React.ReactNode;
}

export function PageHeader({ title, description, metaItems = [], actions }: PageHeaderProps) {
  return (
    <div className="relative overflow-hidden rounded-lg border border-[#94B3DB]/14 bg-gradient-to-br from-[#131F35] via-[#111B2E] to-[#0E1627] px-5 py-5 sm:px-6 sm:py-6">
      {/* Subtle restrained ambient gradient behind the executive page heading */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(460px 180px at 8% 0%, rgba(18, 184, 166, 0.13) 0%, rgba(18, 184, 166, 0) 72%), radial-gradient(420px 180px at 88% 100%, rgba(124, 108, 242, 0.11) 0%, rgba(124, 108, 242, 0) 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-[#12B8A6]/45 via-[#7C6CF2]/25 to-transparent"
      />

      <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          <h1 className="font-display text-[22px] sm:text-2xl font-semibold tracking-[-0.02em] text-[#F1F5F9] leading-snug text-balance">
            {title}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#A8B6CC]">{description}</p>
          {metaItems.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#8FA2BF]">
              {metaItems.map((item, idx) => (
                <React.Fragment key={item}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[#4B5F7E]">
                      ·
                    </span>
                  )}
                  <span className={idx === 0 ? 'font-mono text-[11.5px] text-[#A8B6CC]' : ''}>
                    {item}
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
        )}
      </div>
    </div>
  );
}
