import { useLayoutEffect, useRef, type ReactNode } from "react";

import "./Modal.css";

type ModalProps = {
    onClose: () => void;
    children: ReactNode;
    /** Names the dialog for screen readers. Use this or labelledBy. */
    label?: string;
    labelledBy?: string;
    describedBy?: string;
    role?: "dialog" | "alertdialog";
    /** Leaves the page visible behind the dialog instead of dimming it. */
    transparent?: boolean;
};

/**
 * Shared wrapper for every dialog, built on the browser's own <dialog>.
 *
 * showModal() keeps keyboard focus inside the dialog, and close() returns
 * it to the button that opened it. Escape and clicking outside both close.
 */
export default function Modal({
    onClose,
    children,
    label,
    labelledBy,
    describedBy,
    role = "dialog",
    transparent = false,
}: ModalProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    useLayoutEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) return;

        dialog.showModal();
        dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();

        return () => {
            dialog.close();

            // The opening button may be gone, for example after deleting an
            // entry. Then move focus to the dialog underneath or the page.
            requestAnimationFrame(() => {
                if (document.activeElement !== document.body) return;

                const openDialogs =
                    document.querySelectorAll<HTMLElement>("dialog[open]");

                const target =
                    openDialogs[openDialogs.length - 1] ??
                    document.getElementById("main-content");

                target?.focus({ preventScroll: true });
            });
        };
    }, []);

    return (
        <dialog
            ref={dialogRef}
            className={`modal-backdrop ${transparent ? "modal-backdrop--transparent" : ""}`}
            role={role}
            tabIndex={-1}
            aria-label={label}
            aria-labelledby={labelledBy}
            aria-describedby={describedBy}
            // The browser fires "cancel" when Escape is pressed. File inputs
            // and nested dialogs also fire it, so check where it came from.
            onCancel={(event) => {
                if (event.target !== event.currentTarget) return;

                event.preventDefault();
                onClose();
            }}
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            {children}
        </dialog>
    );
}
