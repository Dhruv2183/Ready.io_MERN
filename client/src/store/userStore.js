import { create } from 'zustand';

// Demo user data for testing without backend
const DEMO_USER = {
    _id: 'demo-user-001',
    username: 'DemoUser',
    email: 'demo@synthcollab.com',
    avatar: null,
    createdAt: new Date().toISOString(),
};

const DEMO_TOKEN = 'demo-token-for-testing-only';

const useUserStore = create((set, get) => ({
    user: null,
    token: localStorage.getItem('token') || null,
    isLoading: false,
    error: null,
    isDemo: localStorage.getItem('isDemo') === 'true',

    // Set user data
    setUser: (user) => set({ user, error: null }),

    // Set token
    setToken: (token) => {
        if (token) {
            localStorage.setItem('token', token);
        } else {
            localStorage.removeItem('token');
        }
        set({ token });
    },

    // Login
    login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetch('http://localhost:5000/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Login failed');
            }

            set({
                user: data.data.user,
                token: data.data.token,
                isLoading: false,
            });

            localStorage.setItem('token', data.data.token);
            return data.data;
        } catch (error) {
            set({ error: error.message, isLoading: false });
            throw error;
        }
    },

    // Register
    register: async (email, username, password) => {
        set({ isLoading: true, error: null });
        try {
            const response = await fetch('http://localhost:5000/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, username, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Registration failed');
            }

            set({
                user: data.data.user,
                token: data.data.token,
                isLoading: false,
            });

            localStorage.setItem('token', data.data.token);
            return data.data;
        } catch (error) {
            set({ error: error.message, isLoading: false });
            throw error;
        }
    },

    // Login as Demo User (no backend required)
    loginAsDemo: () => {
        localStorage.setItem('token', DEMO_TOKEN);
        localStorage.setItem('isDemo', 'true');
        set({
            user: DEMO_USER,
            token: DEMO_TOKEN,
            isDemo: true,
            isLoading: false,
            error: null,
        });
    },

    // Logout
    logout: () => {
        localStorage.removeItem('token');
        localStorage.removeItem('isDemo');
        set({ user: null, token: null, isDemo: false, error: null });
    },

    // Fetch current user
    fetchUser: async () => {
        const token = get().token;
        const isDemo = get().isDemo;

        if (!token) return;

        // For demo mode, just set the demo user without API call
        if (isDemo) {
            set({ user: DEMO_USER, isLoading: false });
            return;
        }

        set({ isLoading: true });
        try {
            const response = await fetch('http://localhost:5000/api/auth/me', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message);
            }

            set({ user: data.data, isLoading: false });
        } catch (error) {
            set({ error: error.message, isLoading: false });
            get().logout();
        }
    },

    // Clear error
    clearError: () => set({ error: null }),
}));

export default useUserStore;
