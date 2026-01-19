const API_URL = 'http://localhost:5000/api';

// Helper function for API calls
async function apiCall(endpoint, options = {}) {
    const token = localStorage.getItem('token');

    const config = {
        headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` }),
            ...options.headers,
        },
        ...options,
    };

    const response = await fetch(`${API_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'API request failed');
    }

    return data;
}

// Auth API
export const authAPI = {
    login: (email, password) =>
        apiCall('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        }),

    register: (email, username, password) =>
        apiCall('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ email, username, password }),
        }),

    getMe: () => apiCall('/auth/me'),

    logout: () => apiCall('/auth/logout', { method: 'POST' }),

    updateProfile: (updates) =>
        apiCall('/auth/profile', {
            method: 'PUT',
            body: JSON.stringify(updates),
        }),
};

// Projects API
export const projectsAPI = {
    getAll: () => apiCall('/projects'),

    getPublic: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return apiCall(`/projects/public${query ? `?${query}` : ''}`);
    },

    getById: (id) => apiCall(`/projects/${id}`),

    create: (data) =>
        apiCall('/projects', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    update: (id, data) =>
        apiCall(`/projects/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        }),

    delete: (id) =>
        apiCall(`/projects/${id}`, {
            method: 'DELETE',
        }),

    invite: (id, email, role = 'editor') =>
        apiCall(`/projects/${id}/invite`, {
            method: 'POST',
            body: JSON.stringify({ email, role }),
        }),

    removeCollaborator: (projectId, userId) =>
        apiCall(`/projects/${projectId}/collaborators/${userId}`, {
            method: 'DELETE',
        }),
};

// Tracks API
export const tracksAPI = {
    getByProject: (projectId) => apiCall(`/tracks/${projectId}`),

    create: (data) =>
        apiCall('/tracks', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    update: (id, data) =>
        apiCall(`/tracks/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        }),

    delete: (id) =>
        apiCall(`/tracks/${id}`, {
            method: 'DELETE',
        }),

    addNote: (trackId, note) =>
        apiCall(`/tracks/${trackId}/notes`, {
            method: 'POST',
            body: JSON.stringify(note),
        }),

    updateNote: (trackId, noteId, updates) =>
        apiCall(`/tracks/${trackId}/notes/${noteId}`, {
            method: 'PUT',
            body: JSON.stringify(updates),
        }),

    deleteNote: (trackId, noteId) =>
        apiCall(`/tracks/${trackId}/notes/${noteId}`, {
            method: 'DELETE',
        }),

    batchUpdateNotes: (trackId, notes) =>
        apiCall(`/tracks/${trackId}/notes`, {
            method: 'PUT',
            body: JSON.stringify({ notes }),
        }),
};

// AI API
export const aiAPI = {
    harmonize: (trackId, projectId) =>
        apiCall('/ai/harmonize', {
            method: 'POST',
            body: JSON.stringify({ trackId, projectId }),
        }),

    suggestChords: (settings) =>
        apiCall('/ai/chords', {
            method: 'POST',
            body: JSON.stringify(settings),
        }),

    suggestMelody: (trackId, style) =>
        apiCall('/ai/melody', {
            method: 'POST',
            body: JSON.stringify({ trackId, style }),
        }),

    applySuggestion: (data) =>
        apiCall('/ai/apply', {
            method: 'POST',
            body: JSON.stringify(data),
        }),
};

// Export API
export const exportAPI = {
    toMidi: (projectId) =>
        apiCall('/export/midi', {
            method: 'POST',
            body: JSON.stringify({ projectId }),
        }),

    toWav: (projectId) =>
        apiCall('/export/wav', {
            method: 'POST',
            body: JSON.stringify({ projectId }),
        }),

    toMp3: (projectId) =>
        apiCall('/export/mp3', {
            method: 'POST',
            body: JSON.stringify({ projectId }),
        }),

    download: (filename) => `${API_URL}/export/download/${filename}`,
};

export default {
    auth: authAPI,
    projects: projectsAPI,
    tracks: tracksAPI,
    ai: aiAPI,
    export: exportAPI,
};
