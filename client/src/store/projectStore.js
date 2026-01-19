import { create } from 'zustand';

const useProjectStore = create((set, get) => ({
    projects: [],
    currentProject: null,
    isLoading: false,
    error: null,

    // Set current project
    setCurrentProject: (project) => set({ currentProject: project }),

    // Fetch user's projects
    fetchProjects: async (token) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetch('http://localhost:5000/api/projects', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to fetch projects');
            }

            set({ projects: data.data, isLoading: false });
            return data.data;
        } catch (error) {
            set({ error: error.message, isLoading: false });
            throw error;
        }
    },

    // Fetch single project
    fetchProject: async (projectId, token) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetch(`http://localhost:5000/api/projects/${projectId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to fetch project');
            }

            set({ currentProject: data.data, isLoading: false });
            return data.data;
        } catch (error) {
            set({ error: error.message, isLoading: false });
            throw error;
        }
    },

    // Create new project
    createProject: async (projectData, token) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetch('http://localhost:5000/api/projects', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify(projectData),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to create project');
            }

            set((state) => ({
                projects: [data.data, ...state.projects],
                isLoading: false,
            }));

            return data.data;
        } catch (error) {
            set({ error: error.message, isLoading: false });
            throw error;
        }
    },

    // Update project
    updateProject: async (projectId, updates, token) => {
        try {
            const response = await fetch(`http://localhost:5000/api/projects/${projectId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify(updates),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to update project');
            }

            set((state) => ({
                currentProject: data.data,
                projects: state.projects.map((p) =>
                    p._id === projectId ? data.data : p
                ),
            }));

            return data.data;
        } catch (error) {
            set({ error: error.message });
            throw error;
        }
    },

    // Delete project
    deleteProject: async (projectId, token) => {
        try {
            const response = await fetch(`http://localhost:5000/api/projects/${projectId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to delete project');
            }

            set((state) => ({
                projects: state.projects.filter((p) => p._id !== projectId),
                currentProject: state.currentProject?._id === projectId ? null : state.currentProject,
            }));

            return true;
        } catch (error) {
            set({ error: error.message });
            throw error;
        }
    },

    // Update project settings locally (for real-time sync)
    updateProjectLocal: (updates) => {
        set((state) => ({
            currentProject: state.currentProject
                ? { ...state.currentProject, ...updates }
                : null,
        }));
    },

    // Clear error
    clearError: () => set({ error: null }),
}));

export default useProjectStore;
