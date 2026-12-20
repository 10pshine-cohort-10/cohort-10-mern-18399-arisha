import { Navigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

const ProtectedRoute = ({ children }) => {
    const {
        isAuthenticated,
        loading,
        sessionStatus,
        retrySession,
    } = useAuth();

    if (loading) {
        return <p className="loading">Loading...</p>;
    }

    if (sessionStatus === "unknown") {
        return (
            <div className="loading">
                <p>
                    Unable to verify your session. Check your connection
                    and try again.
                </p>

                <button onClick={retrySession}>
                    Retry
                </button>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return children;
};

export default ProtectedRoute;
