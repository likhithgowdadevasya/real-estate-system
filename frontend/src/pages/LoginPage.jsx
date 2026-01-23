// frontend/src/pages/LoginPage.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL + '/api/auth';


const LoginPage = ({ onLogin }) => {
    const [formData, setFormData] = useState({ Email: '', Password: '' });
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const response = await axios.post(`${API_BASE_URL}/login`, formData);
            
            // Successful login: Pass user data to the parent component (App.jsx)
            onLogin(response.data); 

            // Redirect to the protected home page
            navigate('/home'); 
            
        } catch (err) {
            setError(err.response?.data?.error || 'Login failed. Check credentials or server status.');
        }
    };
    
    // --- STYLED CONSTANTS ---
    const pageStyle = {
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f8f9fa', // Light gray background
        padding: '20px'
    };

    const formContainerStyle = {
        width: '100%',
        maxWidth: '450px',
        padding: '40px',
        backgroundColor: 'white',
        border: '1px solid #dee2e6',
        borderRadius: '12px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
        textAlign: 'center'
    };

    const inputStyle = {
        padding: '12px',
        border: '1px solid #ced4da',
        borderRadius: '6px',
        width: '100%',
        boxSizing: 'border-box'
    };

    const buttonStyle = {
        padding: '12px',
        background: '#007bff', // Primary Blue
        color: 'white',
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer',
        fontWeight: 'bold',
        transition: 'background 0.3s'
    };

    return (
        <div style={pageStyle}>
            <div style={formContainerStyle}>
                <h2 style={{ marginBottom: '30px', color: '#343a40' }}>🔑 User Login</h2>
                
                {error && <p style={{ color: '#dc3545', border: '1px solid #f8d7da', backgroundColor: '#f8d7da', padding: '10px', borderRadius: '6px' }}>{error}</p>}
                
                <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '15px' }}>
                    <input 
                        name="Email" 
                        value={formData.Email} 
                        onChange={handleChange} 
                        type="email" 
                        placeholder="Email" 
                        required 
                        style={inputStyle}
                    />
                    <input 
                        name="Password" 
                        value={formData.Password} 
                        onChange={handleChange} 
                        type="password" 
                        placeholder="Password" 
                        required 
                        style={inputStyle}
                    />
                    <button 
                        type="submit" 
                        style={buttonStyle}
                        onMouseEnter={(e) => e.target.style.background = '#0056b3'}
                        onMouseLeave={(e) => e.target.style.background = '#007bff'}
                    >
                        Login
                    </button>
                </form>
                
                <p style={{ marginTop: '25px', fontSize: '0.9em' }}>
                    New User? <Link to="/register" style={{ color: '#007bff', textDecoration: 'none', fontWeight: 'bold' }}>Register Here</Link>
                </p>
            </div>
        </div>
    );
};

export default LoginPage;