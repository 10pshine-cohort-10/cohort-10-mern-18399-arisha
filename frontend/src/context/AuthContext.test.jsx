import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";


import { AuthProvider } from "./AuthContext";
import { useAuth } from "./useAuth";

import {
    signupUser,
    loginUser,
    getUserProfile,
} from "../services/authService";

jest.mock("../services/authService", () => ({
    signupUser: jest.fn(),
    loginUser: jest.fn(),
    getUserProfile: jest.fn(),
}));

const AuthConsumer = () => {
    const {
    user,
    loading,
    isAuthenticated,
    profileUnavailable,
    retrySession,
    login,
    logout,
    signup,
   } = useAuth();
    const [error, setError] = React.useState("");

    const handleLogin = async () => {
        try {
            await login({
                email: "test@example.com",
                password: "password123",
            });
            setError("");
        } catch (err) {
            setError(err.message);
        }
    };

    const handleSignup = async () => {
        try {
            await signup({
                name: "Test User",
                email: "test@example.com",
                password: "password123",
            });
            setError("");
        } catch (err) {
            setError(`${err.code}: ${err.message}`);
        }
    };

    return (
        <div>
            <p>Loading: {String(loading)}</p>
            <p>Authenticated: {String(isAuthenticated)}</p>
            <p>Profile unavailable: {String(profileUnavailable)}</p>
            <p>User: {user?.name || "None"}</p>

            {error && <p role="alert">{error}</p>}

            <button onClick={handleLogin}>Login</button>
            <button onClick={logout}>Logout</button>
            <button onClick={handleSignup}>Signup</button>
            <button onClick={retrySession}>Retry Session</button>
        </div>
    );
};

const renderAuthProvider = () =>
    render(
        <AuthProvider>
            <AuthConsumer />
        </AuthProvider>
    );

describe("AuthContext", () => {
    beforeEach(() => {
        sessionStorage.clear();
        jest.clearAllMocks();
    });

    test("restores an existing authenticated session", async () => {
        sessionStorage.setItem("token", "existing-token");

        getUserProfile.mockResolvedValue({
            user: { id: 1, name: "Test User" },
        });

        renderAuthProvider();

        expect(await screen.findByText("User: Test User")).toBeInTheDocument();
        expect(screen.getByText("Authenticated: true")).toBeInTheDocument();
        expect(getUserProfile).toHaveBeenCalledTimes(1);
    });

    test("logs in successfully and stores the token", async () => {
        loginUser.mockResolvedValue({
            token: "new-token",
            user: { id: 1, name: "Test User" },
        });

        renderAuthProvider();

        const user = userEvent.setup();

        await user.click(screen.getByRole("button", { name: "Login" }));

        expect(await screen.findByText("User: Test User")).toBeInTheDocument();
        expect(screen.getByText("Authenticated: true")).toBeInTheDocument();
        expect(sessionStorage.getItem("token")).toBe("new-token");
    });

    test("logs out and removes the stored token", async () => {
        sessionStorage.setItem("token", "existing-token");

        getUserProfile.mockResolvedValue({
            user: { id: 1, name: "Test User" },
        });

        renderAuthProvider();

        expect(await screen.findByText("User: Test User")).toBeInTheDocument();

        const user = userEvent.setup();

        await user.click(screen.getByRole("button", { name: "Logout" }));

        expect(screen.getByText("User: None")).toBeInTheDocument();
        expect(screen.getByText("Authenticated: false")).toBeInTheDocument();
        expect(sessionStorage.getItem("token")).toBeNull();
    });

    test("rejects an invalid login response", async () => {
        loginUser.mockResolvedValue({
            token: null,
            user: null,
        });

        renderAuthProvider();

        const user = userEvent.setup();

        await user.click(screen.getByRole("button", { name: "Login" }));

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Invalid login response from server."
        );

        expect(sessionStorage.getItem("token")).toBeNull();
        expect(screen.getByText("Authenticated: false")).toBeInTheDocument();
    });

    test("reports when signup succeeds but automatic login fails", async () => {
        signupUser.mockResolvedValue({ message: "Account created" });
        loginUser.mockRejectedValue(new Error("Login failed"));

        renderAuthProvider();

        const user = userEvent.setup();

        await user.click(screen.getByRole("button", { name: "Signup" }));

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "SIGNUP_LOGIN_FAILED"
        );

        expect(screen.getByRole("alert")).toHaveTextContent(
            "automatic login failed"
        );

        expect(signupUser).toHaveBeenCalledTimes(1);
        expect(loginUser).toHaveBeenCalledTimes(1);
        expect(sessionStorage.getItem("token")).toBeNull();
    });

    test("clears an invalid session when profile restoration returns 401", async () => {
        sessionStorage.setItem("token", "invalid-token");

        getUserProfile.mockRejectedValue({
            response: { status: 401 },
        });

        renderAuthProvider();

        await waitFor(() => {
            expect(screen.getByText("Loading: false")).toBeInTheDocument();
        });

        expect(sessionStorage.getItem("token")).toBeNull();
        expect(screen.getByText("Authenticated: false")).toBeInTheDocument();
    });

    test("preserves the token when profile restoration fails temporarily", async () => {
        sessionStorage.setItem("token", "existing-token");

        getUserProfile.mockRejectedValue(new Error("Network Error"));

        renderAuthProvider();

        await waitFor(() => {
            expect(screen.getByText("Loading: false")).toBeInTheDocument();
        });

        expect(sessionStorage.getItem("token")).toBe("existing-token");
        expect(screen.getByText("Authenticated: false")).toBeInTheDocument();
    });


test("retries session validation after a temporary failure", async () => {
    sessionStorage.setItem("token", "existing-token");

    getUserProfile
        .mockRejectedValueOnce(new Error("Network Error"))
        .mockResolvedValueOnce({
            user: { id: 1, name: "Test User" },
        });

    renderAuthProvider();

    expect(
        await screen.findByText("Profile unavailable: true")
    ).toBeInTheDocument();

    expect(sessionStorage.getItem("token")).toBe("existing-token");
    expect(screen.getByText("Authenticated: false")).toBeInTheDocument();

    const user = userEvent.setup();

    await user.click(
        screen.getByRole("button", { name: "Retry Session" })
    );

    expect(await screen.findByText("User: Test User")).toBeInTheDocument();
    expect(screen.getByText("Profile unavailable: false")).toBeInTheDocument();
    expect(screen.getByText("Authenticated: true")).toBeInTheDocument();

    expect(sessionStorage.getItem("token")).toBe("existing-token");
    expect(getUserProfile).toHaveBeenCalledTimes(2);
});


});
