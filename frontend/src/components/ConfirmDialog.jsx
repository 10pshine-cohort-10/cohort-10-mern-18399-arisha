const ConfirmDialog = ({
    onConfirm,
    onCancel,
    deleting,
    error,
}) => {
    return (
        <div className="editor-overlay">
            <div
                className="confirm-modal"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-heading"
            >
                <div className="confirm-icon">!</div>

                <h2 id="delete-heading">Delete this note?</h2>

                <p>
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
