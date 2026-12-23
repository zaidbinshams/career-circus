import { Trash2 } from "lucide-react";

import Modal from "./Modal";

type DeleteDialogProps = {
    companyName: string;
    onConfirm: () => void;
    onCancel: () => void;
};

export default function DeleteDialog({
    companyName,
    onConfirm,
    onCancel,
}: DeleteDialogProps) {
    return (
        <Modal
            role="alertdialog"
            labelledBy="delete-dialog-title"
            describedBy="delete-dialog-description"
            onClose={onCancel}
        >
            <section className="confirm-dialog">
                <div className="confirm-dialog__icon">
                    <Trash2 size={22} />
                </div>

                <h2 id="delete-dialog-title">Delete application?</h2>
                <p id="delete-dialog-description">
                    This will remove the application for{" "}
                    <strong>{companyName}</strong> from the current list. This
                    action cannot be undone.
                </p>

                <div className="confirm-dialog__actions">
                    <button
                        type="button"
                        data-autofocus
                        className="button button--secondary"
                        onClick={onCancel}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="button button--primary"
                        onClick={onConfirm}
                    >
                        Delete application
                    </button>
                </div>
            </section>
        </Modal>
    );
}
