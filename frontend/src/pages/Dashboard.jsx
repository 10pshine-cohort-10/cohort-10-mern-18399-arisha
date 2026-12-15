import { useAuth } from "../context/AuthContext";

const Dashboard = () => {
    const { user, logout } = useAuth();

    return (
        <div className="dashboard">
            <header className="dashboard-header">
                <h2>Notes App</h2>
                <button onClick={logout}>Logout</button>
            </header>

            <main className="dashboard-content">
                <h1>Welcome, {user?.name}!</h1>
                <p>You are successfully logged in.</p>
                <p>Your notes dashboard will be available soon.</p>
            </main>
        </div>
    );
};

export default Dashboard;