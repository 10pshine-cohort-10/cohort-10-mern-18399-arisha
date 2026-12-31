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
    const [storageErrorType, setStorageErrorType] = useState(null);

    const requestIdRef = useRef(0);
    const sessionVersionRef = useRef(0);

    const restoreSession = async (requestId, sessionVersion) => {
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
            setStorageErrorType(null);
        } catch (error) {
            if (
                requestId !== requestIdRef.current ||
                sessionVersion !== sessionVersionRef.current
            ) {
                return;
            }

            const status = error.response?.status;

            if (status === 401 || status === 404) {
                setUser(null);

                try {
                    sessionStorage.removeItem("token");
                    setStorageErrorType(null);
                    setSessionStatus("unauthenticated");
                } catch {
                    setStorageErrorType("remove");
                    setSessionStatus("storage-error");
                }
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
        if (storageErrorType === "remove") {
            try {
                sessionStorage.removeItem("token");
                setStorageErrorType(null);
                setUser(null);
                setSessionStatus("unauthenticated");
            } catch {
                setStorageErrorType("remove");
                setSessionStatus("storage-error");
            }

            setLoading(false);
            return;
        }

        let token;

        try {
            token = sessionStorage.getItem("token");
            setStorageErrorType(null);
        } catch {
            setUser(null);
            setStorageErrorType("read");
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

        await restoreSession(requestId, sessionVersion);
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
                    setStorageErrorType("read");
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
                await restoreSession(requestId, sessionVersion);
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
        setStorageErrorType(null);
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
            setStorageErrorType(null);
        } catch {
            setStorageErrorType("remove");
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
