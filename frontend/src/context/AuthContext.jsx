import { useEffect, useRef, useState } from "react";

import {
    signupUser,
    loginUser,
    getUserProfile,
} from "../services/authService";

import { AuthContext } from "./AuthContextValue";

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);

    const [loading, setLoading] = useState(() =>
         Boolean(sessionStorage.getItem("token"))
      );

    const [sessionStatus, setSessionStatus] = useState(() =>
       sessionStorage.getItem("token")
        ? "checking"
        : "unauthenticated"
        );

    const sessionVersionRef = useRef(0);
    const restoreRequestRef = useRef(0);

    const validateSession = async (requestId, sessionVersion, token) => {
        try {
            const response = await getUserProfile();

            if (
                restoreRequestRef.current !== requestId ||
                sessionVersionRef.current !== sessionVersion
            ) {
                return;
            }

            setUser(response.user);
            setSessionStatus("authenticated");
        } catch (error) {
            if (
                restoreRequestRef.current !== requestId ||
                sessionVersionRef.current !== sessionVersion
            ) {
                return;
            }

            const isUnauthorized = error.response?.status === 401;

            if (
                isUnauthorized &&
                sessionStorage.getItem("token") === token
            ) {
                sessionStorage.removeItem("token");
            }

            setUser(null);
            setSessionStatus(
                isUnauthorized ? "unauthenticated" : "unknown"
            );
        } finally {
            if (
                restoreRequestRef.current === requestId &&
                sessionVersionRef.current === sessionVersion
            ) {
                setLoading(false);
            }
        }
    };

    useEffect(() => {
        const requestId = ++restoreRequestRef.current;
        const sessionVersion = sessionVersionRef.current;
        const token = sessionStorage.getItem("token");

        if (!token) {
         return () => {
           restoreRequestRef.current += 1;
                };
              }

        validateSession(requestId, sessionVersion, token);

        return () => {
            restoreRequestRef.current += 1;
        };
    }, []);

    const retrySession = async () => {
        const token = sessionStorage.getItem("token");

        if (!token) {
            setUser(null);
            setSessionStatus("unauthenticated");
            setLoading(false);
            return;
        }

        const requestId = ++restoreRequestRef.current;
        const sessionVersion = sessionVersionRef.current;

        setLoading(true);

        await validateSession(requestId, sessionVersion, token);
    };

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
        sessionVersionRef.current += 1;
        restoreRequestRef.current += 1;

        const response = await loginUser(credentials);

        if (!response.token || !response.user) {
            throw new Error("Invalid login response from server.");
        }

        sessionStorage.setItem("token", response.token);
        setUser(response.user);
        setSessionStatus("authenticated");
        setLoading(false);

        return response;
    };

    const logout = () => {
        sessionVersionRef.current += 1;
        restoreRequestRef.current += 1;

        sessionStorage.removeItem("token");
        setUser(null);
        setSessionStatus("unauthenticated");
        setLoading(false);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                sessionStatus,
                retrySession,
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
