import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

const ProtectedRoute = ({ children }) => {
    const {
        isAuthenticated,
        loading,
        profileUnavailable,
        retrySession,
    } = useAuth();

    if (loading) {
        return <p className="loading">Loading...</p>;
    }

    if (profileUnavailable) {
        return (
            <div role="alert">
                <h2>Session temporarily unavailable</h2>

                <p>
                    We couldn't verify your session. Your saved login token
                    has been retained. Please try again.
                </p>

                <button type="button" onClick={retrySession}>
                    Retry
                </button>

                <p>
                    <Link to="/login">Go to login</Link>
                </p>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return children;
};

export default ProtectedRoute;
