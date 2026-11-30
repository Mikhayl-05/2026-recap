import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { cva, type VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils/cn';

const buttonVariants = cva(
  'relative overflow-hidden inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 text-sm font-medium transition-all duration-200 ease-out active:scale-[0.97] hover:-translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99B69] disabled:pointer-events-none disabled:opacity-50 cursor-pointer group/btn',
  {
    variants: {
      variant: {
        default:
          'bg-[#171916] text-[#F4F0E7] hover:bg-[#292B26] dark:bg-[#F4F0E7] dark:text-[#171916] dark:hover:bg-[#E7DFD0] shadow-xs',
        gold: 'bg-[#B99B69] text-[#171916] hover:bg-[#cbb081] shadow-xs',
        outline:
          'border border-[var(--border-hairline)] bg-transparent text-[var(--text-primary)] hover:bg-[var(--bg-surface)] hover:border-[#B99B69]/55',
        ghost: 'bg-transparent text-[var(--text-primary)] hover:bg-[var(--bg-surface)]/70',
        destructive: 'bg-[#8B2E2E] text-[#F4F0E7] hover:bg-[#732323]',
      },
      size: {
        default: 'h-11 sm:h-10 px-5 py-2 rounded-sm',
        sm: 'h-10 sm:h-9 px-3.5 py-1.5 text-xs rounded-sm',
        lg: 'h-12 px-7 py-3 text-sm tracking-wide rounded-sm',
        icon: 'h-11 w-11 sm:h-10 sm:w-10 rounded-sm',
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
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, children, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size, className }))} {...props}>
      {(variant === 'gold' || variant === 'default' || !variant) && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 ease-out group-hover/btn:translate-x-full"
        />
      )}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">{children}</span>
    </button>
  )
);
Button.displayName = 'Button';

export const Card = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] rounded-sm transition-colors duration-200',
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
        'flex h-11 sm:h-10 w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99B69] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-[96px] w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99B69] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'flex h-11 sm:h-10 w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99B69] disabled:opacity-50',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);
Select.displayName = 'Select';

export const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root
    className={cn(
      'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-[var(--border-hairline)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99B69] data-[state=checked]:bg-[#B99B69] data-[state=unchecked]:bg-[var(--bg-surface)]',
      className
    )}
    {...props}
    ref={ref}
  >
    <SwitchPrimitive.Thumb
      className={cn(
        'pointer-events-none block h-4 w-4 rounded-full bg-[#171916] dark:bg-[#F4F0E7] shadow-sm transition-transform data-[state=checked]:translate-x-6 data-[state=unchecked]:translate-x-1'
      )}
    />
  </SwitchPrimitive.Root>
));
Switch.displayName = 'Switch';

export const Tabs = TabsPrimitive.Root;
export const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      'inline-flex max-w-full overflow-x-auto no-scrollbar items-center gap-1 border border-[var(--border-hairline)] bg-[var(--bg-surface)]/60 p-1 rounded-sm',
      className
    )}
    {...props}
  />
));
TabsList.displayName = 'TabsList';

export const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      'inline-flex items-center justify-center whitespace-nowrap shrink-0 min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors text-[var(--text-secondary)] data-[state=active]:bg-[var(--bg-canvas)] data-[state=active]:text-[var(--text-primary)] data-[state=active]:shadow-xs cursor-pointer',
      className
    )}
    {...props}
  />
));
TabsTrigger.displayName = 'TabsTrigger';

export const TabsContent = TabsPrimitive.Content;

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  className,
  children,
  title,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & { title?: string }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#171916]/75 backdrop-blur-xs transition-opacity duration-200" />
      <DialogPrimitive.Content
        className={cn(
          'dialog-panel-motion fixed left-1/2 top-1/2 z-50 w-[calc(100vw-1.5rem)] sm:w-[94vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] p-4 sm:p-6 shadow-2xl rounded-sm max-h-[90dvh] overflow-y-auto focus:outline-none',
          className
        )}
        {...props}
      >
        {title ? (
          <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-[var(--border-hairline)]">
            <DialogPrimitive.Title className="font-editorial text-xl sm:text-2xl font-medium">
              {title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close
              aria-label="Tutup dialog"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center -mr-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer rounded-sm"
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>
        ) : (
          <DialogPrimitive.Title className="sr-only">Dialog</DialogPrimitive.Title>
        )}
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
