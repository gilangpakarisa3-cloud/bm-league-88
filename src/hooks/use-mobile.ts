'use client';

import * as React from 'react';

const MOBILE_BREAKPOINT = 768;

/**
 * SSR-safe media query hook matching Tailwind's `md:` breakpoint (`< 768px` = mobile).
 */
export function useIsMobile(breakpoint: number = MOBILE_BREAKPOINT): boolean {
  const [isMobile, setIsMobile] = React.useState<boolean>(false);

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const onChange = (event?: MediaQueryListEvent) => {
      setIsMobile(event ? event.matches : mql.matches);
    };

    onChange();

    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    } else {
      mql.addListener(onChange);
      return () => mql.removeListener(onChange);
    }
  }, [breakpoint]);

  return isMobile;
}
