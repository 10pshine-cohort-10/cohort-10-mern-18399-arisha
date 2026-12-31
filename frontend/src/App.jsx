import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { useAuth } from "./context/useAuth";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";

const PublicRoute = ({ children }) => {
    const {
        isAuthenticated,
        loading,
        sessionStatus,
        retrySession,
    } = useAuth();

    if (loading) {
        return <p className="loading">Loading...</p>;
    }

    if (sessionStatus === "storage-error") {
        return (
            <div className="loading">
                <p>
                    Browser storage is unavailable. Please enable cookies
                    and site data for this website, then try again.
                </p>
                <button onClick={retrySession}>Retry</button>
            </div>
        );
    }

    if (sessionStatus === "unknown") {
        return (
            <div className="loading">
                <p>
                    Unable to verify your session. Please check your connection.
                </p>
                <button onClick={retrySession}>Retry</button>
            </div>
        );
    }

    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    return children;
};

const AppRoutes = () => {
    return (
        <Routes>
            <Route
                path="/"
                element={<Navigate to="/dashboard" replace />}
            />

            <Route
                path="/login"
                element={
                    <PublicRoute>
                        <Login />
                    </PublicRoute>
                }
            />

            <Route
                path="/signup"
                element={
                    <PublicRoute>
                        <Signup />
                    </PublicRoute>
                }
            />

            <Route
                path="/dashboard"
                element={
                    <ProtectedRoute>
                        <Dashboard />
                    </ProtectedRoute>
                }
            />

            <Route
                path="*"
                element={<Navigate to="/" replace />}
            />
        </Routes>
    );
};

const App = () => {
    return (
        <BrowserRouter>
            <AuthProvider>
                <AppRoutes />
            </AuthProvider>
        </BrowserRouter>
    );
};

export default App;
