import {
    createContext,
    useContext,
    useEffect,
    useState,
} from "react";

import {
    signupUser,
    loginUser,
    getUserProfile,
} from "../services/authService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const restoreSession = async () => {
            const token = sessionStorage.getItem("token");

            if (!token) {
                setLoading(false);
                return;
            }

            try {
                const response = await getUserProfile();
                setUser(response.user);
            } catch (error) {
                sessionStorage.removeItem("token");
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        restoreSession();
    }, []);

    const signup = async (userData) => {
        await signupUser(userData);

        // Signup does not return a token, so login after registration.
        return login({
            email: userData.email,
            password: userData.password,
        });
    };

    const login = async (credentials) => {
        const response = await loginUser(credentials);

        if (!response.token || !response.user) {
            throw new Error("Invalid login response from server.");
        }

        sessionStorage.setItem("token", response.token);
        setUser(response.user);

        return response;
    };

    const logout = () => {
        sessionStorage.removeItem("token");
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                signup,
                login,
                logout,
                isAuthenticated: Boolean(user),
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider");
    }

    return context;
};