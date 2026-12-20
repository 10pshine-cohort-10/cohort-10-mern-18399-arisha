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
    const [sessionStatus, setSessionStatus] = useState("checking");

    const requestIdRef = useRef(0);
    const sessionVersionRef = useRef(0);

    const restoreSession = async (requestId, sessionVersion, token) => {
        try {
            const response = await getUserProfile();

            if (
                requestId !== requestIdRef.current ||
                sessionVersion !== sessionVersionRef.current
            ) {
                return;
            }

            setUser(response.user);
            setSessionStatus("authenticated");
        } catch (error) {
            if (
                requestId !== requestIdRef.current ||
                sessionVersion !== sessionVersionRef.current
            ) {
                return;
            }

            if (error.response?.status === 401) {
                try {
                    if (sessionStorage.getItem("token") === token) {
                        sessionStorage.removeItem("token");
                    }
                    setSessionStatus("unauthenticated");
                } catch {
                    setSessionStatus("storage-error");
                }

                setUser(null);
            } else {
                setUser(null);
                setSessionStatus("unknown");
            }
        } finally {
            if (
                requestId === requestIdRef.current &&
                sessionVersion === sessionVersionRef.current
            ) {
                setLoading(false);
            }
        }
    };

    const retrySession = async () => {
        let token;

        try {
            token = sessionStorage.getItem("token");
        } catch {
            setUser(null);
            setSessionStatus("storage-error");
            setLoading(false);
            return;
        }

        if (!token) {
            setUser(null);
            setSessionStatus("unauthenticated");
            setLoading(false);
            return;
        }

        const requestId = ++requestIdRef.current;
        const sessionVersion = sessionVersionRef.current;

        setLoading(true);
        setSessionStatus("checking");

        await restoreSession(requestId, sessionVersion, token);
    };

    useEffect(() => {
        let active = true;

        const initializeSession = async () => {
            let token;

            try {
                token = sessionStorage.getItem("token");
            } catch {
                if (active) {
                    setUser(null);
                    setSessionStatus("storage-error");
                    setLoading(false);
                }
                return;
            }

            if (!token) {
                if (active) {
                    setSessionStatus("unauthenticated");
                    setLoading(false);
                }
                return;
            }

            const requestId = ++requestIdRef.current;
            const sessionVersion = sessionVersionRef.current;

            if (active) {
                await restoreSession(requestId, sessionVersion, token);
            }
        };

        initializeSession();

        return () => {
            active = false;
            requestIdRef.current += 1;
        };
    }, []);

    const signup = async (userData) => {
        await signupUser(userData);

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
        const response = await loginUser(credentials);

        if (!response.token || !response.user) {
            throw new Error("Invalid login response from server.");
        }

        try {
            sessionStorage.setItem("token", response.token);
        } catch {
            throw new Error(
                "Login succeeded, but your session could not be saved. Please enable browser storage and try again."
            );
        }

        requestIdRef.current += 1;
        sessionVersionRef.current += 1;

        setUser(response.user);
        setSessionStatus("authenticated");
        setLoading(false);

        return response;
    };

    const logout = () => {
        requestIdRef.current += 1;
        sessionVersionRef.current += 1;

        setUser(null);
        setSessionStatus("unauthenticated");
        setLoading(false);

        try {
            sessionStorage.removeItem("token");
        } catch {
            setSessionStatus("storage-error");
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                signup,
                login,
                logout,
                retrySession,
                sessionStatus,
                isAuthenticated: Boolean(user),
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};
