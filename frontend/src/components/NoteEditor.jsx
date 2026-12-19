import { useEffect, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

import {
    createNote,
    updateNote,
} from "../services/noteService";

const NoteEditor = ({ note, onClose, onSaved }) => {
    const [title, setTitle] = useState(note?.title || "");
    const [errors, setErrors] = useState({});
    const [saveError, setSaveError] = useState("");
    const [saving, setSaving] = useState(false);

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
        editor?.setEditable(!saving);
    }, [editor, saving]);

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

        try {
            setSaving(true);
            editor?.setEditable(false);

            const noteData = {
                title: title.trim(),
                content,
            };

            const response = note
                ? await updateNote(note.id, noteData)
                : await createNote(noteData);

            onSaved(response.note);
            onClose();
        } catch (err) {
            setSaveError(
                err.response?.data?.message ||
                "Unable to save your note. Please try again."
            );
        } finally {
            setSaving(false);
            editor?.setEditable(true);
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
                className="editor-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="editor-heading"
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
                            editor?.isActive("bold")
                        )}

                        {formatButton(
                            "I",
                            () => editor?.chain().focus().toggleItalic().run(),
                            editor?.isActive("italic")
                        )}

                        {formatButton(
                            "H1",
                            () =>
                                editor?.chain().focus()
                                    .toggleHeading({ level: 1 }).run(),
                            editor?.isActive("heading", { level: 1 })
                        )}

                        {formatButton(
                            "H2",
                            () =>
                                editor?.chain().focus()
                                    .toggleHeading({ level: 2 }).run(),
                            editor?.isActive("heading", { level: 2 })
                        )}

                        {formatButton(
                            "• List",
                            () =>
                                editor?.chain().focus()
                                    .toggleBulletList().run(),
                            editor?.isActive("bulletList")
                        )}

                        {formatButton(
                            "1. List",
                            () =>
                                editor?.chain().focus()
                                    .toggleOrderedList().run(),
                            editor?.isActive("orderedList")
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