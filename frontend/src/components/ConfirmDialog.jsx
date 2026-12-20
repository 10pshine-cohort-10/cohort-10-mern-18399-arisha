import { useEffect, useRef } from "react";

const ConfirmDialog = ({
    onConfirm,
    onCancel,
    deleting,
    error,
    fallbackFocusRef,
}) => {
    const dialogRef = useRef(null);
    const cancelButtonRef = useRef(null);
    const previousActiveElementRef = useRef(null);

    // Capture the element that opened the dialog and restore focus
    // only when the dialog unmounts.
    useEffect(() => {
    previousActiveElementRef.current = document.activeElement;
    const fallbackElement = fallbackFocusRef?.current;

    cancelButtonRef.current?.focus();

    return () => {
        const previousActiveElement =
            previousActiveElementRef.current;

        if (previousActiveElement?.isConnected) {
            previousActiveElement.focus();
        } else {
            fallbackElement?.focus();
        }
    };
}, [fallbackFocusRef]);
    // Handle keyboard navigation without resetting focus when
    // the deleting state changes.
    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                event.preventDefault();

                if (!deleting) {
                    onCancel();
                }

                return;
            }

            if (event.key !== "Tab") {
                return;
            }

            const dialog = dialogRef.current;

            if (!dialog) {
                return;
            }

            const focusableElements = dialog.querySelectorAll(
                'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            );

            if (!focusableElements.length) {
                event.preventDefault();
                dialog.focus();
                return;
            }

            const firstElement = focusableElements[0];
            const lastElement =
                focusableElements[focusableElements.length - 1];

            if (!dialog.contains(document.activeElement)) {
                event.preventDefault();
                firstElement.focus();
                return;
            }

            if (
                event.shiftKey &&
                document.activeElement === firstElement
            ) {
                event.preventDefault();
                lastElement.focus();
            } else if (
                !event.shiftKey &&
                document.activeElement === lastElement
            ) {
                event.preventDefault();
                firstElement.focus();
            }
        };

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [deleting, onCancel]);

    // Keep focus inside the dialog when both action buttons are disabled.
    useEffect(() => {
        if (deleting) {
            dialogRef.current?.focus();
        }
    }, [deleting]);

    return (
        <div className="editor-overlay">
            <div
                ref={dialogRef}
                className="confirm-modal"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-heading"
                aria-describedby="delete-description"
                tabIndex={-1}
            >
                <div className="confirm-icon">!</div>

                <h2 id="delete-heading">Delete this note?</h2>

                <p id="delete-description">
                    Are you sure you want to delete this note?
                    This action cannot be undone.
                </p>

                {error && (
                    <p className="field-error" role="alert">
                        {error}
                    </p>
                )}

                <div className="editor-actions">
                    <button
                        ref={cancelButtonRef}
                        type="button"
                        className="cancel-btn"
                        onClick={onCancel}
                        disabled={deleting}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="delete-confirm-btn"
                        onClick={onConfirm}
                        disabled={deleting}
                    >
                        {deleting ? "Deleting..." : "Delete Note"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ConfirmDialog;
