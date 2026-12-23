import { useCallback, useSyncExternalStore } from "react";

/** Returns whether a CSS media query matches, and updates when it changes. */
export function useMediaQuery(query: string): boolean {
    const subscribe = useCallback(
        (onChange: () => void) => {
            const media = window.matchMedia(query);

            media.addEventListener("change", onChange);

            return () => media.removeEventListener("change", onChange);
        },
        [query],
    );

    return useSyncExternalStore(
        subscribe,
        () => window.matchMedia(query).matches,
    );
}
