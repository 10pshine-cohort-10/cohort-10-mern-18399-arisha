import { useEffect, useState } from "react";
import { useAuth } from "../context/useAuth";
import {
    getNotes,
    deleteNote,
} from "../services/noteService";

import NoteEditor from "../components/NoteEditor";
import ConfirmDialog from "../components/ConfirmDialog";

import "../styles/Dashboard.css";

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

    useEffect(() => {
        const fetchNotes = async () => {
            try {
                setError("");
                const response = await getNotes();
                setNotes(response.notes || []);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load your notes. Please try again."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchNotes();
    }, []);

    const filteredNotes = notes.filter((note) =>
        `${note.title} ${note.content || ""}`
            .replace(/<[^>]*>/g, " ")
            .toLowerCase()
            .includes(search.toLowerCase())
    );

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
        if (!deletingNote) return;

        try {
            setDeleting(true);
            setDeleteError("");

            await deleteNote(deletingNote.id);

            setNotes((previousNotes) =>
                previousNotes.filter(
                    (note) => note.id !== deletingNote.id
                )
            );

            setDeletingNote(null);
        } catch (err) {
            setDeleteError(
                err.response?.data?.message ||
                "Unable to delete this note. Please try again."
            );
        } finally {
            setDeleting(false);
        }
    };

    const formatDate = (date) => {
        if (!date) return "Recently updated";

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
        return (content || "")
            .replace(/<[^>]*>/g, " ")
            .replace(/&nbsp;/g, " ")
            .replace(/&amp;/g, "&")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 150);
    };

    return (
        <div className="dashboard">
            <aside className="sidebar">
                <h2 className="app-logo">
                    <span>✦</span> NoteSpace
                </h2>

                <nav className="sidebar-nav">
                    <p className="nav-heading">WORKSPACE</p>

                    <div className="nav-item active">
                        <span>▤</span> All Notes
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
                        className="create-note-btn"
                        onClick={() => {
                            setEditingNote(null);
                            setEditorOpen(true);
                        }}
                    >
                        + Create Note
                    </button>
                </header>

                <section className="notes-toolbar">
                    <div className="search-wrapper">
                        <span>⌕</span>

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
                        <div className="empty-icon">✎</div>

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
                                onClick={() => {
                                    setEditingNote(null);
                                    setEditorOpen(true);
                                }}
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
                                    <span className="note-card-icon">✎</span>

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
                    />
                )}

                {deletingNote && (
                    <ConfirmDialog
                        onConfirm={handleDeleteNote}
                        onCancel={() => {
                            if (!deleting) {
                                setDeletingNote(null);
                                setDeleteError("");
                            }
                        }}
                        deleting={deleting}
                        error={deleteError}
                    />
                )}
            </main>
        </div>
    );
};

export default Dashboard;
