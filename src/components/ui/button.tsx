import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e18eb7] focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-r from-[#e18eb7] to-[#d97aa9] text-white shadow-sm hover:from-[#d67ba8] hover:to-[#cc6b9b] active:scale-[0.99]',
        soft: 'bg-[#fdebf3] text-[#a94477] hover:bg-[#fbdceb] border border-[#f8d5e5]',
        outline:
          'border border-[#f1d5e2] bg-white text-[#4b384a] hover:bg-[#fff7fa] hover:border-[#e7bdd0]',
        ghost: 'text-[#6c556a] hover:bg-[#fdebf3]/70 hover:text-[#a94477]',
        destructive: 'bg-[#e55d78] text-white hover:bg-[#d34965]',
        accent: 'bg-[#f4ebfb] text-[#7c4cc4] border border-[#e5d2f7] hover:bg-[#ecddf9]',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-lg px-3 text-xs',
        lg: 'h-11 rounded-xl px-6 text-sm',
        icon: 'h-9 w-9 rounded-xl',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  }
);
Button.displayName = 'Button';
