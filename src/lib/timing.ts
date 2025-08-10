export function debounce<T extends (...args: any[]) => void>(fn: T, wait = 300) {
  let t: any;
  return (...args: Parameters<T>) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

export function throttle<T extends (...args: any[]) => void>(fn: T, limit = 200) {
  let inThrottle = false;
  let lastArgs: any;
  return (...args: Parameters<T>) => {
    lastArgs = args;
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
        if (lastArgs !== args) fn(...lastArgs);
      }, limit);
    }
  };
}


