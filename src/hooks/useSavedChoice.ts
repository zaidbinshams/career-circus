import { useState } from "react";

/**
 * Like useState, but remembers the value in this browser. Used for small
 * choices such as the theme. The first choice is the default.
 */
export function useSavedChoice<Choice extends string>(
    storageKey: string,
    choices: readonly Choice[],
): [Choice, (next: Choice) => void] {
    const [choice, setChoice] = useState<Choice>(() => {
        try {
            const saved = localStorage.getItem(storageKey);

            return choices.find((option) => option === saved) ?? choices[0];
        } catch {
            return choices[0];
        }
    });

    function changeChoice(next: Choice) {
        setChoice(next);

        try {
            localStorage.setItem(storageKey, next);
        } catch {
            // The choice remains usable during this session.
        }
    }

    return [choice, changeChoice];
}
