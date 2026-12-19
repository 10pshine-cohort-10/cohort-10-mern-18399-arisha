import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { jest, describe, beforeEach, test, expect } from "@jest/globals";
import ProtectedRoute from "./ProtectedRoute";
import { useAuth } from "../context/useAuth";

jest.mock("../context/useAuth", () => ({
    useAuth: jest.fn(),
}));

describe("ProtectedRoute", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("shows loading message while authentication is loading", () => {
        useAuth.mockReturnValue({
            isAuthenticated: false,
            loading: true,
        });

        render(
            <MemoryRouter>
                <ProtectedRoute>
                    <h1>Dashboard</h1>
                </ProtectedRoute>
            </MemoryRouter>
        );

        expect(screen.getByText("Loading...")).toBeInTheDocument();
        expect(screen.queryByText("Dashboard")).not.toBeInTheDocument();
    });

    test("redirects unauthenticated users to login", () => {
        useAuth.mockReturnValue({
            isAuthenticated: false,
            loading: false,
        });

        render(
            <MemoryRouter initialEntries={["/dashboard"]}>
                <Routes>
                    <Route
                        path="/dashboard"
                        element={
                            <ProtectedRoute>
                                <h1>Dashboard</h1>
                            </ProtectedRoute>
                        }
                    />
                    <Route path="/login" element={<h1>Login Page</h1>} />
                </Routes>
            </MemoryRouter>
        );

        expect(screen.getByText("Login Page")).toBeInTheDocument();
        expect(screen.queryByText("Dashboard")).not.toBeInTheDocument();
    });

    test("renders protected content for authenticated users", () => {
        useAuth.mockReturnValue({
            isAuthenticated: true,
            loading: false,
        });

        render(
            <MemoryRouter>
                <ProtectedRoute>
                    <h1>Dashboard</h1>
                </ProtectedRoute>
            </MemoryRouter>
        );

        expect(screen.getByText("Dashboard")).toBeInTheDocument();
    });
});