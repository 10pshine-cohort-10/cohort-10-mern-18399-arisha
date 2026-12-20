import { useEffect, useRef, useState } from "react";

import {
    signupUser,
    loginUser,
    getUserProfile,
} from "../services/authService";

import { AuthContext } from "./AuthContextValue";

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [profileUnavailable, setProfileUnavailable] = useState(false);

    const sessionRequestId = useRef(0);

    const restoreSession = async (isActive = () => true) => {
        const requestId = ++sessionRequestId.current;
        const token = sessionStorage.getItem("token");

        if (!token) {
            if (requestId === sessionRequestId.current && isActive()) {
                setUser(null);
                setProfileUnavailable(false);
                setLoading(false);
            }

            return;
        }

        setLoading(true);
        setProfileUnavailable(false);

        try {
            const response = await getUserProfile();

            if (
                requestId !== sessionRequestId.current ||
                !isActive()
            ) {
                return;
            }

            setUser(response.user);
            setProfileUnavailable(false);
        } catch (error) {
            if (
                requestId !== sessionRequestId.current ||
                !isActive()
            ) {
                return;
            }

            const status = error.response?.status;

            if (status === 401 || status === 403) {
                sessionStorage.removeItem("token");
                setUser(null);
                setProfileUnavailable(false);
            } else {
                // Keep the token because the failure may be temporary.
                setUser(null);
                setProfileUnavailable(true);
            }
        } finally {
            if (
                requestId === sessionRequestId.current &&
                isActive()
            ) {
                setLoading(false);
            }
        }
    };

   useEffect(() => {
    let isActive = true;

    Promise.resolve().then(() => {
        if (isActive) {
            restoreSession(() => isActive);
        }
    });

    return () => {
        isActive = false;
    };
}, []);
    const signup = async (userData) => {
        const signupRequestId = sessionRequestId.current;

        await signupUser(userData);

        if (signupRequestId !== sessionRequestId.current) {
            const signupError = new Error(
                "Your account was created successfully, but automatic login was skipped because your session changed. Please log in using your new account."
            );

            signupError.code = "SIGNUP_SESSION_SUPERSEDED";

            throw signupError;
        }

        try {
            return await login({
                email: userData.email,
                password: userData.password,
            });
        } catch (error) {
            const signupLoginError = new Error(
                "Your account was created successfully, but automatic login failed. Please log in using your new account."
            );

            signupLoginError.code = "SIGNUP_LOGIN_FAILED";
            signupLoginError.cause = error;

            throw signupLoginError;
        }
    };


    const login = async (credentials) => {
        const requestId = ++sessionRequestId.current;

        const response = await loginUser(credentials);

        if (requestId !== sessionRequestId.current) {
            throw new Error("Login request was cancelled.");
        }

        if (!response.token || !response.user) {
            throw new Error("Invalid login response from server.");
        }

        sessionStorage.setItem("token", response.token);
        setUser(response.user);
        setProfileUnavailable(false);
        setLoading(false);

        return response;
    };

    const logout = () => {
        // Invalidate any profile or login request still in progress.
        sessionRequestId.current += 1;

        sessionStorage.removeItem("token");
        setUser(null);
        setProfileUnavailable(false);
        setLoading(false);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                profileUnavailable,
                signup,
                login,
                logout,
                retrySession: () => restoreSession(),
                isAuthenticated: Boolean(user),
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};
