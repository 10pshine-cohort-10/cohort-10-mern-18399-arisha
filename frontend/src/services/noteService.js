import api from "./api";

export const getNotes = async () => {
    const response = await api.get("/notes");
    return response.data;
};

export const getNote = async (id) => {
    const response = await api.get(`/notes/${id}`);
    return response.data;
};

export const createNote = async (noteData, clientRequestId) => {
    const response = await api.post("/notes", {
        ...noteData,
        clientRequestId,
    });

    return response.data;
};

export const updateNote = async (id, noteData) => {
    const response = await api.put(`/notes/${id}`, noteData);
    return response.data;
};

export const deleteNote = async (id, expectedUpdatedAt) => {
    const response = await api.delete(`/notes/${id}`, {
        data: {
            expectedUpdatedAt,
        },
    });

    return response.data;
};
