import { Component, Suspense, type ReactNode } from "react";

import Modal from "./Modal";

/** Shows the fallback if anything inside fails to load or display. */
class ErrorBoundary extends Component<
    { fallback: ReactNode; children: ReactNode },
    { hasFailed: boolean }
> {
    state = { hasFailed: false };

    static getDerivedStateFromError() {
        return { hasFailed: true };
    }

    render() {
        return this.state.hasFailed ? this.props.fallback : this.props.children;
    }
}

type LazyDialogProps = {
    label: string;
    className: string;
    onClose: () => void;
    children: ReactNode;
};

/**
 * A dialog whose content is downloaded the first time it is opened.
 * It shows a message while loading, or if the download fails.
 */
export default function LazyDialog({
    label,
    className,
    onClose,
    children,
}: LazyDialogProps) {
    const renderMessage = (message: string) => (
        <Modal label={label} onClose={onClose}>
            <section className="confirm-dialog">
                <h2>{label}</h2>
                <p role="status">{message}</p>
                <div className="confirm-dialog__actions">
                    <button
                        type="button"
                        className="button button--secondary"
                        onClick={onClose}
                    >
                        Close
                    </button>
                </div>
            </section>
        </Modal>
    );

    return (
        <ErrorBoundary
            fallback={renderMessage(
                "This could not be opened. Check your connection, refresh the page and try again. Your saved applications are safe.",
            )}
        >
            <Suspense fallback={renderMessage("Loading…")}>
                <Modal label={label} onClose={onClose}>
                    <div className={`modal-dialog ${className}`}>
                        {children}
                    </div>
                </Modal>
            </Suspense>
        </ErrorBoundary>
    );
}
