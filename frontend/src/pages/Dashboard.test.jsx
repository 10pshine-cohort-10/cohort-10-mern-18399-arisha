import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
    jest,
    describe,
    beforeEach,
    test,
    expect,
} from "@jest/globals";

import Dashboard from "./Dashboard";
import { useAuth } from "../context/useAuth";
import { getNotes, deleteNote } from "../services/noteService";

jest.mock("../context/useAuth", () => ({
    useAuth: jest.fn(),
}));

jest.mock("../services/noteService", () => ({
    getNotes: jest.fn(),
    deleteNote: jest.fn(),
}));

jest.mock("../components/NoteEditor", () => ({
    __esModule: true,
    default: ({ note, onClose, onSaved }) => (
        <div role="dialog" aria-label="Note editor">
            <p>{note ? `Editing: ${note.title}` : "Creating a note"}</p>

            <button
                onClick={() =>
                    onSaved({
                        id: note?.id || 2,
                        title: note ? "Updated note" : "New test note",
                        content: "<p>Test content</p>",
                        updated_at: "2026-12-19T10:00:00.000Z",
                    })
                }
            >
                Save editor note
            </button>

            <button onClick={onClose}>Close editor</button>
        </div>
    ),
}));

jest.mock("../components/ConfirmDialog", () => ({
    __esModule: true,
    default: ({ onConfirm, onCancel, error, deleting }) => (
        <div role="dialog" aria-label="Confirm deletion">
            {error && <p role="alert">{error}</p>}

            <button onClick={onConfirm} disabled={deleting}>
                Confirm delete
            </button>

            <button onClick={onCancel} disabled={deleting}>
                Cancel delete
            </button>
        </div>
    ),
}));

const sampleNote = {
    id: 1,
    title: "First note",
    content: "<p>This is my <strong>first note</strong>.</p>",
    updated_at: "2026-12-19T10:00:00.000Z",
};

const renderDashboard = () => render(<Dashboard />);

describe("Dashboard", () => {
    beforeEach(() => {
        jest.clearAllMocks();

        useAuth.mockReturnValue({
            user: { id: 1, name: "Test User" },
            logout: jest.fn(),
        });

        getNotes.mockResolvedValue({
            notes: [],
        });

        deleteNote.mockResolvedValue({
            message: "Note deleted successfully",
        });
    });

    test("shows loading state and disables Create Note while loading", async () => {
        let resolveNotes;

        getNotes.mockReturnValue(
            new Promise((resolve) => {
                resolveNotes = resolve;
            })
        );

        renderDashboard();

        expect(screen.getByText("Loading your notes...")).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "+ Create Note" })
        ).toBeDisabled();

        resolveNotes({ notes: [] });

        expect(
            await screen.findByText("Your space is waiting")
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", { name: "+ Create Note" })
        ).toBeEnabled();
    });

    test("displays notes and the logged-in user's name", async () => {
        getNotes.mockResolvedValue({
            notes: [sampleNote],
        });

        renderDashboard();

        expect(
            await screen.findByRole("heading", { name: "First note" })
        ).toBeInTheDocument();

        expect(screen.getByText(/Welcome back,/)).toBeInTheDocument();
        expect(screen.getByText("1 note")).toBeInTheDocument();
        expect(
            screen.getByText("This is my first note.")
        ).toBeInTheDocument();
    });

    test("searches rich-text content and decodes HTML entities", async () => {
        getNotes.mockResolvedValue({
            notes: [
                {
                    ...sampleNote,
                    content:
                        "<p>Hello <strong>AT&amp;T</strong></p><script>hiddenword</script>",
                },
            ],
        });

        const user = userEvent.setup();

        renderDashboard();

        await screen.findByRole("heading", { name: "First note" });

        const searchInput = screen.getByRole("searchbox", {
            name: "Search notes",
        });

        await user.type(searchInput, "AT&T");

        expect(
            screen.getByRole("heading", { name: "First note" })
        ).toBeInTheDocument();

        await user.clear(searchInput);
        await user.type(searchInput, "hiddenword");

        expect(screen.getByText("No matching notes")).toBeInTheDocument();
        expect(
            screen.queryByRole("heading", { name: "First note" })
        ).not.toBeInTheDocument();
    });

    test("opens the editor and adds a newly created note", async () => {
        const user = userEvent.setup();

        renderDashboard();

        await screen.findByText("Your space is waiting");

        await user.click(
            screen.getByRole("button", { name: "+ Create Note" })
        );

        expect(screen.getByRole("dialog", { name: "Note editor" }))
            .toBeInTheDocument();

        expect(screen.getByText("Creating a note")).toBeInTheDocument();

        await user.click(
            screen.getByRole("button", { name: "Save editor note" })
        );

        expect(
            screen.getByRole("heading", { name: "New test note" })
        ).toBeInTheDocument();

        expect(screen.getByText("1 note")).toBeInTheDocument();
    });

    test("deletes a note after confirmation", async () => {
        getNotes.mockResolvedValue({
            notes: [sampleNote],
        });

        const user = userEvent.setup();

        renderDashboard();

        await screen.findByRole("heading", { name: "First note" });

        await user.click(
            screen.getByRole("button", { name: "Delete First note" })
        );

        expect(
            screen.getByRole("dialog", { name: "Confirm deletion" })
        ).toBeInTheDocument();

        await user.click(
            screen.getByRole("button", { name: "Confirm delete" })
        );

        await waitFor(() => {
           expect(deleteNote).toHaveBeenCalledWith(
             1,
             sampleNote.updated_at
);
        });

        expect(
            screen.queryByRole("heading", { name: "First note" })
        ).not.toBeInTheDocument();

        expect(screen.getByText("Your space is waiting")).toBeInTheDocument();
    });

    test("shows an error when deleting a note fails", async () => {
        getNotes.mockResolvedValue({
            notes: [sampleNote],
        });

        deleteNote.mockRejectedValue({
            response: {
                data: {
                    message: "Unable to delete note",
                },
            },
        });

        const user = userEvent.setup();

        renderDashboard();

        await screen.findByRole("heading", { name: "First note" });

        await user.click(
            screen.getByRole("button", { name: "Delete First note" })
        );

        await user.click(
            screen.getByRole("button", { name: "Confirm delete" })
        );

        expect(
            await screen.findByRole("alert")
        ).toHaveTextContent("Unable to delete note");

        expect(
            screen.getByRole("heading", { name: "First note" })
        ).toBeInTheDocument();
    });
});
