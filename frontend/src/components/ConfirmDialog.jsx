import { useEffect, useRef } from "react";

const ConfirmDialog = ({
    note,
    onConfirm,
    onCancel,
    deleting,
    error,
    fallbackFocusRef,
}) => {
    const dialogRef = useRef(null);
    const cancelButtonRef = useRef(null);

    // Capture the original focus before moving focus into the dialog.
    useEffect(() => {
        const previousActiveElement = document.activeElement;
        const fallbackElement = fallbackFocusRef?.current;

        return () => {
            if (previousActiveElement?.isConnected) {
                previousActiveElement.focus();
            } else if (fallbackElement?.isConnected) {
                fallbackElement.focus();
            }
        };
    }, [fallbackFocusRef]);

    // Move focus according to the current deletion state.
    useEffect(() => {
        if (deleting) {
            dialogRef.current?.focus();
        } else {
            cancelButtonRef.current?.focus();
        }
    }, [deleting]);

    // Keep keyboard focus inside the dialog.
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

            if (deleting) {
                event.preventDefault();
                dialogRef.current?.focus();
                return;
            }

            const focusableElements =
                dialogRef.current?.querySelectorAll(
                    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
                );

            if (!focusableElements?.length) {
                event.preventDefault();
                dialogRef.current?.focus();
                return;
            }

            const firstElement = focusableElements[0];
            const lastElement =
                focusableElements[focusableElements.length - 1];

            const focusIsOutside =
                !dialogRef.current?.contains(document.activeElement);

            if (focusIsOutside) {
                event.preventDefault();

                if (event.shiftKey) {
                    lastElement.focus();
                } else {
                    firstElement.focus();
                }

                return;
            }

            if (
                event.shiftKey &&
                (document.activeElement === firstElement ||
                    document.activeElement === dialogRef.current)
            ) {
                event.preventDefault();
                lastElement.focus();
            } else if (
                !event.shiftKey &&
                (document.activeElement === lastElement ||
                    document.activeElement === dialogRef.current)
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
                <div className="confirm-icon" aria-hidden="true">
                    !
                </div>

                <h2 id="delete-heading">Delete this note?</h2>

                <p id="delete-description">
                    Are you sure you want to delete this note?
                    This action cannot be undone.
                </p>
                {note && (
    <div>
        <strong>{note.title}</strong>
        <p>{note.content
            ? new DOMParser()
                .parseFromString(note.content, "text/html")
                .body.textContent
            : "No content"}
        </p>
    </div>
)}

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
