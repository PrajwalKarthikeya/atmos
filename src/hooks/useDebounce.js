import { useEffect, useState } from 'react';

/**
 * Delay updating a rapidly changing value (such as search input text)
 * until the user pauses typing for `delayMs`.
 */
export function useDebounce(value, delayMs = 350) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
