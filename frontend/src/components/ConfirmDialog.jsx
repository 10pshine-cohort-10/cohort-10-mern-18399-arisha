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

    useEffect(() => {
        const previousActiveElement = document.activeElement;
        const fallbackElement = fallbackFocusRef?.current;

        cancelButtonRef.current?.focus();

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

            const focusableElements =
                dialogRef.current?.querySelectorAll(
                    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
                );

            if (!focusableElements?.length) {
                event.preventDefault();
                return;
            }

            const firstElement = focusableElements[0];
            const lastElement =
                focusableElements[focusableElements.length - 1];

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

            if (previousActiveElement?.isConnected) {
                previousActiveElement.focus();
            } else {
                fallbackElement?.focus();
            }
        };
    }, [deleting, onCancel, fallbackFocusRef]);

    return (
        <div className="editor-overlay">
            <div
                ref={dialogRef}
                className="confirm-modal"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-heading"
                aria-describedby="delete-description"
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
