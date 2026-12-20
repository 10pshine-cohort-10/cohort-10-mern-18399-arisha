import { useEffect, useRef, useState } from "react";
import {
    EditorContent,
    useEditor,
    useEditorState,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

import {
    createNote,
    updateNote,
    getNotes,
} from "../services/noteService";

const NoteEditor = ({ note, onClose, onSaved }) => {
    const [title, setTitle] = useState(note?.title || "");
    const [errors, setErrors] = useState({});
    const [saveError, setSaveError] = useState("");
    const [saving, setSaving] = useState(false);

    const contentChangedRef = useRef(false);
    const modalRef = useRef(null);
    const titleInputRef = useRef(null);
    const previousActiveElementRef = useRef(null);

    const editor = useEditor({
        extensions: [StarterKit],
        content: note?.content || "",
        editable: !saving,
        immediatelyRender: false,
        shouldRerenderOnTransaction: true,
        onUpdate: () => {
            contentChangedRef.current = true;
        },
        editorProps: {
            attributes: {
                class: "rich-editor-content",
                "aria-label": "Note content",
            },
        },
    });

    const editorState = useEditorState({
        editor,
        selector: ({ editor }) => ({
            isBold: editor?.isActive("bold") || false,
            isItalic: editor?.isActive("italic") || false,
            isHeading1:
                editor?.isActive("heading", { level: 1 }) || false,
            isHeading2:
                editor?.isActive("heading", { level: 2 }) || false,
            isBulletList: editor?.isActive("bulletList") || false,
            isOrderedList: editor?.isActive("orderedList") || false,
        }),
    });

    useEffect(() => {
        editor?.setEditable(!saving);
    }, [editor, saving]);

    // Move focus into the modal and restore it when the modal closes.
    useEffect(() => {
        previousActiveElementRef.current = document.activeElement;
        titleInputRef.current?.focus();

        return () => {
            const previousElement = previousActiveElementRef.current;

            if (previousElement?.isConnected) {
                previousElement.focus();
            }
        };
    }, []);

    // Keep keyboard focus inside the modal.
    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                event.preventDefault();

                if (!saving) {
                    onClose();
                }

                return;
            }

            if (event.key !== "Tab") {
                return;
            }

            const modal = modalRef.current;

            if (!modal) {
                return;
            }

            const focusableElements = modal.querySelectorAll(
                'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [contenteditable="true"], [href], [tabindex]:not([tabindex="-1"])'
            );

            if (!focusableElements.length) {
                event.preventDefault();
                modal.focus();
                return;
            }

            const firstElement = focusableElements[0];
            const lastElement =
                focusableElements[focusableElements.length - 1];

            if (!modal.contains(document.activeElement)) {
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
    }, [saving, onClose]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        const contentChanged = contentChangedRef.current;
        const content = editor?.getHTML() || "";
        const plainContent = editor?.getText().trim() || "";

        const newErrors = {};

        if (!title.trim()) {
            newErrors.title = "Please enter a note title.";
        }

        // Validate edited content. Untouched existing content is preserved.
        if (!note && !plainContent) {
            newErrors.content = "Please enter note content.";
        }

        if (note && contentChanged && !plainContent) {
            newErrors.content = "Please enter note content.";
        }

        setErrors(newErrors);
        setSaveError("");

        if (Object.keys(newErrors).length > 0) {
            return;
        }

        try {
            setSaving(true);
            editor?.setEditable(false);

            let contentToSave = content;

            if (note && !contentChanged) {
                // Retrieve the latest server copy so a title-only edit
                // does not overwrite a body saved by another session.
                const latestResponse = await getNotes();

                const latestNote = (latestResponse.notes || []).find(
                    (item) => item.id === note.id
                );

                if (!latestNote) {
                    throw new Error(
                        "This note could not be found. Please refresh and try again."
                    );
                }

                contentToSave = latestNote.content;
            }

            const noteData = {
                title: title.trim(),
                content: contentToSave,
            };

            const response = note
                ? await updateNote(note.id, noteData)
                : await createNote(noteData);

            onSaved(response.note);
            onClose();
        } catch (err) {
            setSaveError(
                err.response?.data?.message ||
                err.message ||
                "Unable to save your note. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    const formatButton = (label, action, active = false) => (
        <button
            type="button"
            className={`format-btn ${active ? "format-active" : ""}`}
            onClick={action}
            disabled={saving || !editor}
            title={label}
            aria-label={label}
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
                        disabled={saving}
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
                            editorState?.isBold
                        )}

                        {formatButton(
                            "I",
                            () => editor?.chain().focus().toggleItalic().run(),
                            editorState?.isItalic
                        )}

                        {formatButton(
                            "H1",
                            () =>
                                editor?.chain().focus()
                                    .toggleHeading({ level: 1 }).run(),
                            editorState?.isHeading1
                        )}

                        {formatButton(
                            "H2",
                            () =>
                                editor?.chain().focus()
                                    .toggleHeading({ level: 2 }).run(),
                            editorState?.isHeading2
                        )}

                        {formatButton(
                            "• List",
                            () =>
                                editor?.chain().focus()
                                    .toggleBulletList().run(),
                            editorState?.isBulletList
                        )}

                        {formatButton(
                            "1. List",
                            () =>
                                editor?.chain().focus()
                                    .toggleOrderedList().run(),
                            editorState?.isOrderedList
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
                            disabled={saving || !editor}
                        >
                            {saving
                                ? "Saving..."
                                : note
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
