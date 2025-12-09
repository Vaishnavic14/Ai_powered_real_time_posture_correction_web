/**
 * Simple Authentication Service using localStorage
 */

const Auth = {
    // Keys for localStorage
    USERS_KEY: 'gym_posture_users',
    CURRENT_USER_KEY: 'gym_posture_current_user',

    /**
     * Register a new user
     * @param {string} name 
     * @param {string} email 
     * @param {string} password 
     * @returns {object} result { success: boolean, message: string }
     */
    register: (name, email, password) => {
        const users = JSON.parse(localStorage.getItem(Auth.USERS_KEY) || '[]');

        // Check if email already exists
        if (users.find(u => u.email === email)) {
            return { success: false, message: 'Email already registered' };
        }

        const newUser = {
            id: Date.now().toString(),
            name,
            email,
            password, // In a real app, hash this!
            joinedDate: new Date().toISOString(),
            stats: {
                totalSquats: 0,
                totalSessions: 0,
                lastSessionDate: null
            },
            profile: {
                height: '',
                weight: '',
                age: ''
            }
        };

        users.push(newUser);
        localStorage.setItem(Auth.USERS_KEY, JSON.stringify(users));

        // Auto login after register
        Auth.login(email, password);

        return { success: true, message: 'Registration successful' };
    },

    /**
     * Login a user
     * @param {string} email 
     * @param {string} password 
     * @returns {object} result { success: boolean, message: string }
     */
    login: (email, password) => {
        const users = JSON.parse(localStorage.getItem(Auth.USERS_KEY) || '[]');
        const user = users.find(u => u.email === email && u.password === password);

        if (user) {
            // Store current user (excluding password for safety in session)
            const { password, ...safeUser } = user;
            localStorage.setItem(Auth.CURRENT_USER_KEY, JSON.stringify(safeUser));
            return { success: true, message: 'Login successful' };
        }

        return { success: false, message: 'Invalid credentials' };
    },

    /**
     * Logout current user
     */
    logout: () => {
        localStorage.removeItem(Auth.CURRENT_USER_KEY);
        window.location.href = 'login.html';
    },

    /**
     * Get current logged in user
     * @returns {object|null}
     */
    getCurrentUser: () => {
        return JSON.parse(localStorage.getItem(Auth.CURRENT_USER_KEY));
    },

    /**
     * Check if user is logged in, if not redirect to login
     */
    checkAuth: () => {
        if (!Auth.getCurrentUser()) {
            window.location.href = 'login.html';
        }
    },

    /**
     * Update user stats or profile
     * @param {object} updates 
     */
    updateUser: (updates) => {
        const currentUser = Auth.getCurrentUser();
        if (!currentUser) return;

        const users = JSON.parse(localStorage.getItem(Auth.USERS_KEY) || '[]');
        const userIndex = users.findIndex(u => u.id === currentUser.id);

        if (userIndex !== -1) {
            // Update in main storage
            users[userIndex] = { ...users[userIndex], ...updates };
            localStorage.setItem(Auth.USERS_KEY, JSON.stringify(users));

            // Update current session
            const { password, ...safeUser } = users[userIndex];
            localStorage.setItem(Auth.CURRENT_USER_KEY, JSON.stringify(safeUser));
        }
    }
};
