import * as React from 'react';
import { cn } from '@/lib/utils';

export const Card = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'rounded-2xl border border-[#f5dce7] bg-white text-[#2f2330] shadow-soft',
        className
      )}
      {...props}
    />
  )
);
Card.displayName = 'Card';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'flex h-10 w-full rounded-xl border border-[#eed4e1] bg-white px-3.5 py-2 text-sm text-[#2f2330] placeholder:text-[#a894a6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e18eb7]/60 focus-visible:border-[#e18eb7] disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[84px] w-full rounded-xl border border-[#eed4e1] bg-white px-3.5 py-2.5 text-sm text-[#2f2330] placeholder:text-[#a894a6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e18eb7]/60 focus-visible:border-[#e18eb7] disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const SelectNative = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-10 w-full rounded-xl border border-[#eed4e1] bg-white px-3 py-2 text-sm text-[#2f2330] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e18eb7]/60 focus-visible:border-[#e18eb7] disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
      className
    )}
    {...props}
  />
));
SelectNative.displayName = 'SelectNative';

export function Badge({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        className
      )}
    >
      {children}
    </span>
  );
}
