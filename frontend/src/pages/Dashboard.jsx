import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/useAuth";

import {
    getNotes,
    getNote,
    deleteNote,
} from "../services/noteService";

import NoteEditor from "../components/NoteEditor";
import ConfirmDialog from "../components/ConfirmDialog";

import "../styles/Dashboard.css";

// Convert rich HTML into readable plain text.
// This also decodes HTML entities and separates block elements.
const getPlainText = (content) => {
    if (!content) {
        return "";
    }

    const parser = new DOMParser();
    const parsedDocument = parser.parseFromString(
        String(content),
        "text/html"
    );

    parsedDocument.querySelectorAll("script, style").forEach((element) => {
        element.remove();
    });

    const blockElements = new Set([
        "ADDRESS",
        "ARTICLE",
        "BLOCKQUOTE",
        "DIV",
        "H1",
        "H2",
        "H3",
        "H4",
        "H5",
        "H6",
        "LI",
        "OL",
        "P",
        "PRE",
        "SECTION",
        "TABLE",
        "TR",
        "UL",
    ]);

    const extractNodeText = (node) => {
        if (node.nodeType === 3) {
            return node.nodeValue || "";
        }

        if (node.nodeType !== 1) {
            return "";
        }

        if (node.tagName === "BR") {
            return " ";
        }

        const childrenText = Array.from(node.childNodes)
            .map(extractNodeText)
            .join("");

        if (blockElements.has(node.tagName)) {
            return ` ${childrenText} `;
        }

        return childrenText;
    };

    return extractNodeText(parsedDocument.body)
        .replace(/\s+/g, " ")
        .trim();
};

const Dashboard = () => {
    const { user, logout } = useAuth();

    const [notes, setNotes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    const [editorOpen, setEditorOpen] = useState(false);
    const [editingNote, setEditingNote] = useState(null);

    const [deletingNote, setDeletingNote] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    const createNoteButtonRef = useRef(null);

    useEffect(() => {
        let isMounted = true;

        const fetchNotes = async () => {
            try {
                setError("");

                const response = await getNotes();

                if (isMounted) {
                    setNotes(response.notes || []);
                }
            } catch (err) {
                if (isMounted) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load your notes. Please try again."
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchNotes();

        return () => {
            isMounted = false;
        };
    }, []);

    const openCreateEditor = () => {
        if (loading) {
            return;
        }

        setEditingNote(null);
        setEditorOpen(true);
    };

    const normalizedSearch = search
        .trim()
        .replace(/\s+/g, " ")
        .toLowerCase();

    const filteredNotes = notes.filter((note) => {
        const searchableText = [
            note.title || "",
            getPlainText(note.content),
        ]
            .join(" ")
            .toLowerCase();

        return searchableText.includes(normalizedSearch);
    });

    const handleNoteSaved = (savedNote) => {
        setNotes((previousNotes) => {
            const exists = previousNotes.some(
                (item) => item.id === savedNote.id
            );

            if (exists) {
                return previousNotes.map((item) =>
                    item.id === savedNote.id ? savedNote : item
                );
            }

            return [savedNote, ...previousNotes];
        });
    };

       const handleDeleteNote = async () => {
        if (!deletingNote || deleting) {
            return;
        }

        try {
            setDeleting(true);
            setDeleteError("");

            await deleteNote(
                deletingNote.id,
                deletingNote.updated_at
            );

            setNotes((previousNotes) =>
                previousNotes.filter(
                    (note) => note.id !== deletingNote.id
                )
            );

            setDeletingNote(null);
        } catch (err) {
            if (err.response?.status === 404) {
                
                setNotes((previousNotes) =>
                    previousNotes.filter(
                        (note) => note.id !== deletingNote.id
                    )
                );

                setDeletingNote(null);
                setDeleteError("");
                return;
            }

            if (err.response?.status === 409) {
                try {
                    const response = await getNote(deletingNote.id);
                    const latestNote = response.note;

                    setNotes((previousNotes) =>
                        previousNotes.map((note) =>
                            note.id === latestNote.id
                                ? latestNote
                                : note
                        )
                    );

                    setDeletingNote(latestNote);

                    setDeleteError(
                        "This note was updated elsewhere. Review the latest version and confirm deletion again if you still want to delete it."
                    );
                } catch (refreshError) {
                    if (refreshError.response?.status === 404) {
                        setNotes((previousNotes) =>
                            previousNotes.filter(
                                (note) => note.id !== deletingNote.id
                            )
                        );

                        setDeletingNote(null);
                        setDeleteError("");
                    } else {
                        setDeleteError(
                            "This note changed elsewhere, but its latest version could not be loaded. Please refresh your dashboard."
                        );
                    }
                }

                return;
            }

            setDeleteError(
                err.response?.data?.message ||
                "Unable to delete this note. Please try again."
            );
        } finally {
            setDeleting(false);
        }
    };

    const formatDate = (date) => {
        if (!date) {
            return "Recently updated";
        }

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Recently updated";
        }

        return parsedDate.toLocaleDateString(undefined, {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const getPreview = (content) => {
        return getPlainText(content).slice(0, 150);
    };

    return (
        <div className="dashboard">
            <aside className="sidebar">
                <h2 className="app-logo">
                    <span aria-hidden="true">N</span> NoteSpace
                </h2>

                <nav className="sidebar-nav">
                    <p className="nav-heading">WORKSPACE</p>

                    <div className="nav-item active">
                        <span aria-hidden="true">•</span> All Notes
                    </div>
                </nav>

                <div className="sidebar-bottom">
                    <div className="user-avatar">
                        {user?.name?.charAt(0)?.toUpperCase() || "U"}
                    </div>

                    <div className="user-details">
                        <strong>{user?.name || "User"}</strong>
                        <span>Personal account</span>
                    </div>

                    <button
                        className="logout-btn"
                        onClick={logout}
                    >
                        Log out
                    </button>
                </div>
            </aside>

            <main className="dashboard-main">
                <header className="dashboard-header">
                    <div>
                        <p className="welcome-label">
                            YOUR PERSONAL SPACE
                        </p>

                        <h1>My Notes</h1>

                        <p className="header-subtitle">
                            Welcome back, {user?.name || "there"}.
                            Keep your thoughts organized.
                        </p>
                    </div>

                    <button
                        ref={createNoteButtonRef}
                        className="create-note-btn"
                        onClick={openCreateEditor}
                        disabled={loading}
                    >
                        + Create Note
                    </button>
                </header>

                <section className="notes-toolbar">
                    <div className="search-wrapper">
                        <span aria-hidden="true">⌕</span>

                        <input
                            type="search"
                            placeholder="Search your notes..."
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            aria-label="Search notes"
                        />
                    </div>

                    <span className="notes-count">
                        {notes.length} {notes.length === 1 ? "note" : "notes"}
                    </span>
                </section>

                {error && (
                    <div className="error-message" role="alert">
                        {error}

                        <button
                            onClick={() => window.location.reload()}
                        >
                            Retry
                        </button>
                    </div>
                )}

                {loading ? (
                    <div className="loading-state">
                        <div className="loading-spinner" />
                        <p>Loading your notes...</p>
                    </div>
                ) : filteredNotes.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">✦</div>

                        <h2>
                            {search
                                ? "No matching notes"
                                : "Your space is waiting"}
                        </h2>

                        <p>
                            {search
                                ? "Try a different search keyword."
                                : "Create your first note and start capturing your ideas."}
                        </p>

                        {!search && (
                            <button
                                className="create-note-btn"
                                onClick={openCreateEditor}
                                disabled={loading}
                            >
                                + Create Your First Note
                            </button>
                        )}
                    </div>
                ) : (
                    <section className="notes-grid">
                        {filteredNotes.map((note) => (
                            <article className="note-card" key={note.id}>
                                <div className="note-card-top">
                                    <span className="note-card-icon">
                                        ✦
                                    </span>

                                    <div className="note-card-actions">
                                        <button
                                            className="card-action edit-action"
                                            onClick={() => {
                                                setEditingNote(note);
                                                setEditorOpen(true);
                                            }}
                                            aria-label={`Edit ${note.title}`}
                                        >
                                            Edit
                                        </button>

                                        <button
                                            className="card-action delete-action"
                                            onClick={() => {
                                                setDeleteError("");
                                                setDeletingNote(note);
                                            }}
                                            aria-label={`Delete ${note.title}`}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>

                                <h3>{note.title}</h3>

                                <p className="note-preview">
                                    {getPreview(note.content) ||
                                        "No content preview available."}
                                </p>

                                <div className="note-card-footer">
                                    <span>
                                        Updated {formatDate(note.updated_at)}
                                    </span>
                                </div>
                            </article>
                        ))}
                    </section>
                )}

         {editorOpen && (
                    <NoteEditor
                        note={editingNote}
                        onClose={() => {
                            setEditorOpen(false);
                            setEditingNote(null);
                        }}
                        onSaved={handleNoteSaved}
                        fallbackFocusRef={createNoteButtonRef}
                    />
                )}

                {deletingNote && (
                    <ConfirmDialog
                        note={deletingNote}
                        onConfirm={handleDeleteNote}
                        onCancel={() => {
                            if (!deleting) {
                                setDeletingNote(null);
                                setDeleteError("");
                            }
                        }}
                        deleting={deleting}
                        error={deleteError}
                        fallbackFocusRef={createNoteButtonRef}
                    />
                )}
            </main>
        </div>
    );
};

export default Dashboard;