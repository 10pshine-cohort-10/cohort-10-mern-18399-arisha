import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

import {
    createNote,
    getNote,
    updateNote,
} from "../services/noteService";

const NoteEditor = ({
    note,
    onClose,
    onSaved,
    fallbackFocusRef,
}) => {
    const [title, setTitle] = useState(note?.title || "");
    const [errors, setErrors] = useState({});
    const [saveError, setSaveError] = useState("");
    const [saving, setSaving] = useState(false);
    const [latestUpdatedAt, setLatestUpdatedAt] = useState(
    note?.updated_at || null
);
   const [latestNote, setLatestNote] = useState(null);
   const [recoveredCreateNote, setRecoveredCreateNote] = useState(null);
   const [draftForCopy, setDraftForCopy] = useState("");
  const [copyMessage, setCopyMessage] = useState("");

    const modalRef = useRef(null);
    const titleInputRef = useRef(null);
    const createRequestRef = useRef({
    clientRequestId: window.crypto.randomUUID(),
    payload: null,
});

    const editor = useEditor({
        extensions: [StarterKit],
        content: note?.content || "",
        editable: !saving,
        immediatelyRender: false,
        editorProps: {
            attributes: {
                class: "rich-editor-content",
                "aria-label": "Note content",
            },
        },
    });

    useEffect(() => {
        // Programmatic editability changes must not mark content as edited.
        editor?.setEditable(!saving && !draftForCopy, false);
    }, [editor, saving, draftForCopy]);

    // Manage initial focus, keyboard containment, and focus restoration.
    useEffect(() => {
        const previousActiveElement = document.activeElement;
        const fallbackElement = fallbackFocusRef?.current;

        titleInputRef.current?.focus();

        const handleKeyDown = (event) => {
            if (event.key !== "Tab") {
                return;
            }

            const focusableElements =
                modalRef.current?.querySelectorAll(
                    'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href], [contenteditable="true"], [tabindex]:not([tabindex="-1"])'
                );

            if (!focusableElements?.length) {
                event.preventDefault();
                modalRef.current?.focus();
                return;
            }

            const firstElement = focusableElements[0];
            const lastElement =
                focusableElements[focusableElements.length - 1];

            const focusIsOutside =
                !modalRef.current?.contains(document.activeElement);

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
            } else if (fallbackElement?.isConnected) {
                fallbackElement.focus();
            }
        };
    }, [fallbackFocusRef]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        const content = editor?.getHTML() || "";
        const plainContent = editor?.getText().trim() || "";

        const newErrors = {};

        if (!title.trim()) {
            newErrors.title = "Please enter a note title.";
        }

        if (!plainContent) {
            newErrors.content = "Please enter note content.";
        }

        setErrors(newErrors);
        setSaveError("");

        if (Object.keys(newErrors).length > 0) {
            return;
        }

        let replayedNote = null;

        try {
            setSaving(true);
            editor?.setEditable(false, false);

             const noteData = {
                title: title.trim(),
                content,
                ...(note && {
                    expectedUpdatedAt: latestUpdatedAt,
                }),
            };

            let savedNote;

            if (note || recoveredCreateNote) {
                const targetNote = note || recoveredCreateNote;
                const response = await updateNote(targetNote.id, {
                    ...noteData,
                    expectedUpdatedAt: note
                        ? latestUpdatedAt
                        : targetNote.updated_at,
                });
                savedNote = response.note;
            } else {
                if (!createRequestRef.current.payload) {
                    createRequestRef.current.payload = {
                        title: noteData.title,
                        content: noteData.content,
                    };
                }

                const originalPayload = createRequestRef.current.payload;
                const createResponse = await createNote(
                    originalPayload,
                    createRequestRef.current.clientRequestId
                );

                savedNote = createResponse.note;
                replayedNote = savedNote;

                const matchesCurrentDraft =
                    savedNote.title === noteData.title &&
                    savedNote.content === noteData.content;

                const matchesOriginalPayload =
                    savedNote.title === originalPayload.title &&
                    savedNote.content === originalPayload.content;

                if (!matchesCurrentDraft && !matchesOriginalPayload) {
                    setLatestNote(savedNote);
                    setSaveError(
                        "The recovered note has changed in another session. Review the latest version below before deciding whether to overwrite it."
                    );
                    return;
                }

                if (matchesOriginalPayload && !matchesCurrentDraft) {
                    const updateResponse = await updateNote(savedNote.id, {
                        ...noteData,
                        expectedUpdatedAt: savedNote.updated_at,
                    });
                    savedNote = updateResponse.note;
                }
            }

            if (
                savedNote.title !== noteData.title ||
                savedNote.content !== noteData.content
            ) {
                throw new Error(
                    "Your latest edits could not be confirmed as saved. Please try again."
                );
            }

onSaved(savedNote);
onClose();

        } catch (err) {
            if (
                !note &&
                !recoveredCreateNote &&
                !replayedNote &&
                err.response?.status === 413
            ) {
                createRequestRef.current.payload = null;
            }

            if (
                (note || recoveredCreateNote || replayedNote) &&
                err.response?.status === 409
            ) {
                try {
                    const targetNote = note || recoveredCreateNote || replayedNote;
                    const latestResponse = await getNote(targetNote.id);

                    setLatestNote(latestResponse.note);
                    setSaveError(
                        "This note was updated in another session. Review the latest version below before deciding whether to overwrite it."
                    );
                } catch {
                    setDraftForCopy(
                        `${title.trim()}\n\n${plainContent}`
                    );

                    setSaveError(
                        "This note was updated elsewhere, but the latest version could not be loaded. Your draft is preserved below. Copy it before closing."
                    );
                }
            } else {
                if (
                    !note &&
                    !recoveredCreateNote &&
                    err.response?.status === 409
                ) {
                    createRequestRef.current = {
                        clientRequestId: window.crypto.randomUUID(),
                        payload: null,
                    };
                }

                setSaveError(
                    err.response?.data?.message ||
                    "Unable to save your note. Please try again."
                );
            }
        }finally {
            setSaving(false);
        }
    };

    const formatButton = (
        label,
        action,
        active = false,
        accessibleLabel = label
    ) => (
        <button
            type="button"
            className={`format-btn ${active ? "format-active" : ""}`}
            onClick={action}
            disabled={saving || Boolean(draftForCopy) || !editor}
            title={accessibleLabel}
            aria-label={accessibleLabel}
            aria-pressed={active}
        >
            {label}
        </button>
    );

    return (
        <div
            className="editor-overlay"
            onMouseDown={(event) => {
                if (
                    event.target === event.currentTarget &&
                    !saving
                ) {
                    onClose();
                }
            }}
        >
            <div
                ref={modalRef}
                className="editor-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="editor-heading"
                tabIndex={-1}
            >
                <div className="editor-header">
                    <div>
                        <span className="editor-eyebrow">
                            YOUR PERSONAL SPACE
                        </span>

                        <h2 id="editor-heading">
                            {note ? "Edit Note" : "Create New Note"}
                        </h2>
                    </div>

                    <button
                        type="button"
                        className="close-editor"
                        onClick={onClose}
                        disabled={saving}
                        aria-label="Close editor"
                    >
                        ×
                    </button>
                </div>

                <form onSubmit={handleSubmit} noValidate>
                    <label htmlFor="note-title">Note title</label>

                    <input
                        ref={titleInputRef}
                        id="note-title"
                        type="text"
                        placeholder="Give your note a title..."
                        maxLength={255}
                        value={title}
                        disabled={saving || Boolean(draftForCopy)}
                        onChange={(event) => {
                            setTitle(event.target.value);

                            setErrors((previous) => ({
                                ...previous,
                                title: "",
                            }));
                        }}
                        aria-invalid={Boolean(errors.title)}
                    />

                    {errors.title && (
                        <p className="field-error" role="alert">
                            {errors.title}
                        </p>
                    )}

                    <label>Content</label>

                    <div className="editor-toolbar">
                        {formatButton(
                            "B",
                            () => editor?.chain().focus().toggleBold().run(),
                            editor?.isActive("bold"),
                            "Bold"
                        )}

                        {formatButton(
                            "I",
                            () => editor?.chain().focus().toggleItalic().run(),
                            editor?.isActive("italic"),
                            "Italic"
                        )}

                        {formatButton(
                            "H1",
                            () =>
                                editor?.chain().focus()
                                    .toggleHeading({ level: 1 }).run(),
                            editor?.isActive("heading", { level: 1 }),
                            "Heading 1"
                        )}

                        {formatButton(
                            "H2",
                            () =>
                                editor?.chain().focus()
                                    .toggleHeading({ level: 2 }).run(),
                            editor?.isActive("heading", { level: 2 }),
                            "Heading 2"
                        )}

                        {formatButton(
                            "• List",
                            () =>
                                editor?.chain().focus()
                                    .toggleBulletList().run(),
                            editor?.isActive("bulletList"),
                            "Bullet list"
                        )}

                        {formatButton(
                            "1. List",
                            () =>
                                editor?.chain().focus()
                                    .toggleOrderedList().run(),
                            editor?.isActive("orderedList"),
                            "Numbered list"
                        )}
                    </div>

                    <div className="editor-content-wrapper">
                        <EditorContent editor={editor} />
                    </div>

                    {errors.content && (
                        <p className="field-error" role="alert">
                            {errors.content}
                        </p>
                    )}

                    {saveError && (
                        <p className="field-error" role="alert">
                            {saveError}
                        </p>
                    )}
                    {draftForCopy && (
    <div className="field-error" role="alert">
        <strong>Your unsaved draft</strong>

        <p>
            Copy this text somewhere safe before closing.
        </p>

        <textarea
            value={draftForCopy}
            readOnly
            rows={6}
            aria-label="Your unsaved note draft"
            onFocus={(event) => event.target.select()}
            style={{
                width: "100%",
                marginTop: "10px",
                padding: "10px",
                resize: "vertical",
            }}
        />

        <button
            type="button"
            onClick={async () => {
                try {
                    await navigator.clipboard.writeText(
                        draftForCopy
                    );
                    setCopyMessage("Draft copied successfully.");
                } catch {
                    setCopyMessage(
                        "Automatic copying failed. Select the text above and copy it manually."
                    );
                }
            }}
        >
            Copy draft
        </button>

        {copyMessage && <p>{copyMessage}</p>}
    </div>
)}
                    {latestNote && (
    <div className="field-error" role="alert">
        <strong>Latest saved version</strong>

        <p>Title: {latestNote.title}</p>

        <p>
            Content:{" "}
            {new DOMParser()
                .parseFromString(latestNote.content, "text/html")
                .body.textContent}
        </p>

        <button
            type="button"
            onClick={() => {
                if (note) {
                    setLatestUpdatedAt(latestNote.updated_at);
                } else {
                    setRecoveredCreateNote(latestNote);
                }

                setLatestNote(null);
                setSaveError(
                    "You approved overwriting the latest version. Review your draft and click Save Changes to continue."
                );
            }}
            disabled={saving}
        >
            I reviewed this version — allow overwrite
        </button>
    </div>
)}
                    <div className="editor-actions">
                        <button
                            type="button"
                            className="cancel-btn"
                            onClick={onClose}
                            disabled={saving}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="save-btn"
                            disabled={saving || Boolean(draftForCopy) || !editor}
                        >
                            {saving
                                ? "Saving..."
                                : note || recoveredCreateNote
                                    ? "Save Changes"
                                    : "Create Note"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default NoteEditor;
