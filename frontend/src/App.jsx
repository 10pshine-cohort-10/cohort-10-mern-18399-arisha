import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { useAuth } from "./context/useAuth";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";

const SessionUnavailable = ({ retrySession }) => {
    return (
        <div role="alert">
            <p>
                Unable to verify your existing session. Please check your
                connection and try again.
            </p>

            <button type="button" onClick={retrySession}>
                Retry
            </button>
        </div>
    );
};

const PublicRoute = ({ children }) => {
    const {
        isAuthenticated,
        loading,
        profileUnavailable,
        retrySession,
    } = useAuth();

    if (loading) {
        return <p className="loading">Loading...</p>;
    }

    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <>
            {profileUnavailable && (
                <SessionUnavailable retrySession={retrySession} />
            )}

            {children}
        </>
    );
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
