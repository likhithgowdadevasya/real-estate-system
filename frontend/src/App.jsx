import React, { useState } from 'react'; 
import { Routes, Route, Link, Navigate } from 'react-router-dom'; 

// Import Auth Pages
import LoginPage from './pages/LoginPage.jsx';
import RegistrationPage from './pages/RegistrationPage.jsx';
import HomePage from './pages/HomePage.jsx'; 

// Import CRUD Pages
import UsersPage from './pages/UsersPage.jsx';
import AgentsPage from './pages/AgentsPage.jsx';
import PropertiesPage from './pages/PropertiesPage.jsx';
import OffersPage from './pages/OffersPage.jsx';
import BookingsPage from './pages/BookingsPage.jsx';
// Import Admin Page
import AdminPage from './pages/AdminPage.jsx'; 

const App = () => {
  // State to store logged-in user information
  const [user, setUser] = useState(null); 

  // Function to handle successful login (passed to LoginPage)
  const handleLogin = (userData) => {
    setUser(userData);
    // Store user data locally to be accessed by helper components (e.g., PropertiesPage)
    window.localStorage.setItem('currentUser', JSON.stringify(userData));
  };

  // Function to handle logout
  const handleLogout = () => {
    setUser(null);
    window.localStorage.removeItem('currentUser');
  };

  // Component that wraps a route and redirects to login if user is not set
  const ProtectedRoute = ({ children }) => {
    // Check local storage/prop for user state persistence
    if (!user && window.localStorage.getItem('currentUser')) {
         const storedUser = JSON.parse(window.localStorage.getItem('currentUser'));
         setUser(storedUser);
         return children;
    }
    return user ? children : <Navigate to="/" replace />;
  };

  // Simple inline styling
  const navStyle = { padding: '10px', background: '#333', color: 'white', display: 'flex', justifyContent: 'space-between' };
  const linkStyle = { margin: '0 15px', color: 'white', textDecoration: 'none' };

  return (
    <div>
      <header>
        <nav style={navStyle}>
          <div style={{ display: 'flex' }}>
            <h3 style={{ margin: '0 30px 0 0' }}>🏠 Real Estate Management</h3>
            {user && (
                <>
                    <Link to="/home" style={linkStyle}>Home</Link>
                    
                    {/* CRITICAL FIX: Show Users link if the user is Admin OR Agent */}
                    {(user.Role === 'Admin' || user.Role === 'Agent') && (
                        <Link to="/users" style={linkStyle}>Users</Link>
                    )}
                    
                    <Link to="/agents" style={linkStyle}>Agents</Link>
                    <Link to="/properties" style={linkStyle}>Properties</Link>
                    <Link to="/offers" style={linkStyle}>Offers</Link>
                    <Link to="/bookings" style={linkStyle}>Bookings</Link>

                    {/* NEW: Admin Link (Visible only to Admin role) */}
                    {/* {user.Role === 'Admin' && (
                        <Link to="/admin" style={linkStyle}>Admin</Link>
                    )} */}
                </>
            )}
          </div>
          {user && (
              <div style={{display: 'flex', alignItems: 'center'}}>
                <span style={{marginRight: '10px'}}>Welcome, {user.Name} ({user.Role})</span>
                <button onClick={handleLogout} style={{padding: '5px 10px'}}>Logout</button>
              </div>
          )}
        </nav>
      </header>
      <main style={{ padding: '20px' }}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LoginPage onLogin={handleLogin} />} />
          <Route path="/register" element={<RegistrationPage />} />

          {/* Protected Routes */}
          <Route 
            path="/home" 
            element={
              <ProtectedRoute>
                <HomePage loggedInUser={user} /> 
              </ProtectedRoute>
            } 
          />
          
          <Route path="/users" element={<ProtectedRoute><UsersPage loggedInUser={user} /></ProtectedRoute>} />
          <Route path="/agents" element={<ProtectedRoute><AgentsPage loggedInUser={user} /></ProtectedRoute>} />
          <Route path="/properties" element={<ProtectedRoute><PropertiesPage loggedInUser={user} /></ProtectedRoute>} />
          <Route path="/offers" element={<ProtectedRoute><OffersPage loggedInUser={user} /></ProtectedRoute>} />
          <Route path="/bookings" element={<ProtectedRoute><BookingsPage loggedInUser={user} /></ProtectedRoute>} />
          
          {/* NEW: Admin Route */}
          <Route path="/admin" element={<ProtectedRoute><AdminPage loggedInUser={user} /></ProtectedRoute>} />
        </Routes>
      </main>
    </div>
  );
};

export default App;