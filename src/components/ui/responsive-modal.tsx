'use client';

import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { triggerHaptic } from '@/lib/haptics';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface ResponsiveModalContextValue {
  isMobile: boolean;
  onOpenChange?: (open: boolean) => void;
}

const ResponsiveModalContext = React.createContext<ResponsiveModalContextValue>({
  isMobile: false,
});

export interface ResponsiveModalProps extends React.ComponentProps<typeof Dialog> {}

/**
 * Adaptive Modal Container:
 * - Desktop (`>= 768px`): Renders standard centered `Dialog`.
 * - Mobile (`< 768px`): Renders an Apple iOS 18 Liquid Glass Bottom Sheet with a tactile drag-to-dismiss handle,
 *   safe-area bottom padding, and smooth internal scroll containment.
 */
export function ResponsiveModal({ children, onOpenChange, ...props }: ResponsiveModalProps) {
  const isMobile = useIsMobile();

  return (
    <ResponsiveModalContext.Provider value={{ isMobile, onOpenChange }}>
      <Dialog onOpenChange={onOpenChange} {...props}>
        {children}
      </Dialog>
    </ResponsiveModalContext.Provider>
  );
}

export const ResponsiveModalTrigger = DialogTrigger;
export const ResponsiveModalClose = DialogClose;

export interface ResponsiveModalContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  /** Extra classes applied only when rendered as a Mobile Bottom Sheet */
  sheetClassName?: string;
  /** Extra classes applied only when rendered as a Desktop Dialog */
  dialogClassName?: string;
  /** Show top iOS grabber pill on mobile (defaults to true) */
  showHandle?: boolean;
  /** Hide top-right circular close button */
  hideCloseButton?: boolean;
}

export const ResponsiveModalContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  ResponsiveModalContentProps
>(
  (
    {
      className,
      sheetClassName,
      dialogClassName,
      showHandle = true,
      hideCloseButton = false,
      children,
      ...props
    },
    forwardedRef
  ) => {
    const { isMobile, onOpenChange } = React.useContext(ResponsiveModalContext);
    const sheetNodeRef = React.useRef<HTMLDivElement | null>(null);
    const dragStateRef = React.useRef<{
      startY: number;
      startTime: number;
      currentDeltaY: number;
      active: boolean;
    }>({
      startY: 0,
      startTime: 0,
      currentDeltaY: 0,
      active: false,
    });

    const setRefs = React.useCallback(
      (node: HTMLDivElement | null) => {
        sheetNodeRef.current = node;
        if (typeof forwardedRef === 'function') {
          forwardedRef(node);
        } else if (forwardedRef) {
          (forwardedRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
        }
      },
      [forwardedRef]
    );

    const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
      if (e.touches.length !== 1) return;
      dragStateRef.current = {
        startY: e.touches[0].clientY,
        startTime: performance.now(),
        currentDeltaY: 0,
        active: true,
      };
      if (sheetNodeRef.current) {
        sheetNodeRef.current.style.transition = 'none';
      }
    };

    const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
      if (!dragStateRef.current.active || e.touches.length !== 1) return;
      const deltaY = Math.max(0, e.touches[0].clientY - dragStateRef.current.startY);
      dragStateRef.current.currentDeltaY = deltaY;
      if (sheetNodeRef.current) {
        sheetNodeRef.current.style.transform = `translate3d(0, ${deltaY}px, 0)`;
      }
    };

    const handleTouchEnd = () => {
      if (!dragStateRef.current.active) return;
      const { currentDeltaY, startTime } = dragStateRef.current;
      dragStateRef.current.active = false;

      const elapsed = Math.max(1, performance.now() - startTime);
      const velocity = currentDeltaY / elapsed; // px per ms

      if (currentDeltaY > 88 || (currentDeltaY > 32 && velocity > 0.55)) {
        triggerHaptic('light');
        if (sheetNodeRef.current) {
          sheetNodeRef.current.style.transition = 'transform 220ms cubic-bezier(0.32, 0.72, 0, 1)';
          sheetNodeRef.current.style.transform = 'translate3d(0, 100%, 0)';
        }
        onOpenChange?.(false);
      } else if (sheetNodeRef.current) {
        sheetNodeRef.current.style.transition = 'transform 300ms cubic-bezier(0.32, 0.72, 0, 1)';
        sheetNodeRef.current.style.transform = 'translate3d(0, 0, 0)';
      }
    };

    if (!isMobile) {
      return (
        <DialogContent
          ref={forwardedRef}
          className={cn(className, dialogClassName)}
          {...props}
        >
          {children}
        </DialogContent>
      );
    }

    return (
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[3px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 duration-200" />
        <DialogPrimitive.Content
          ref={setRefs}
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[28px] border-x border-white/[0.14] liquid-glass-sheet px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2 text-foreground outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom data-[state=closed]:duration-200 data-[state=open]:duration-300 ios-spring',
            className,
            sheetClassName
          )}
          {...props}
        >
          {showHandle && (
            <div
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchEnd}
              className="flex w-full shrink-0 cursor-grab items-center justify-center py-2.5 touch-none select-none active:cursor-grabbing"
              aria-hidden="true"
            >
              <div className="h-1.5 w-11 rounded-full bg-white/25 transition-colors active:bg-white/45" />
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
            {children}
          </div>

          {!hideCloseButton && (
            <DialogPrimitive.Close
              onClick={() => triggerHaptic('light')}
              className="absolute right-3.5 top-3.5 z-50 flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.14] bg-white/[0.08] text-white/80 transition-all hover:bg-white/[0.16] hover:text-white active:scale-90 focus:outline-none focus:ring-2 focus:ring-ring disabled:pointer-events-none after:absolute after:-inset-1.5"
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    );
  }
);
ResponsiveModalContent.displayName = 'ResponsiveModalContent';

export function ResponsiveModalHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <DialogHeader
      className={cn('text-left pr-10 sm:pr-0 space-y-1.5 pb-2', className)}
      {...props}
    />
  );
}

export function ResponsiveModalBody({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex-1 overflow-y-auto overscroll-contain py-1', className)}
      {...props}
    />
  );
}

export function ResponsiveModalFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <DialogFooter
      className={cn('pt-3 gap-2 sm:gap-0', className)}
      {...props}
    />
  );
}

export const ResponsiveModalTitle = DialogTitle;
export const ResponsiveModalDescription = DialogDescription;
