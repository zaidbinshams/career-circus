import { Moon, Sun } from "lucide-react";

export type ThemeMode = "light" | "dark";

type ThemeSwitchProps = {
    theme: ThemeMode;
    onChange: (theme: ThemeMode) => void;
};

export default function ThemeSwitch({ theme, onChange }: ThemeSwitchProps) {
    const nextTheme: ThemeMode = theme === "light" ? "dark" : "light";

    return (
        <button
            type="button"
            className="theme-switch"
            onClick={() => onChange(nextTheme)}
            aria-label={`Switch to ${nextTheme} theme`}
            title={`Switch to ${nextTheme} theme`}
        >
            <Sun size={16} />
            <span className="theme-switch-track" aria-hidden="true">
                <span
                    className={`theme-switch-thumb ${theme === "dark" ? "theme-switch-thumb--dark" : ""}`}
                />
            </span>
            <Moon size={16} />
        </button>
    );
}
