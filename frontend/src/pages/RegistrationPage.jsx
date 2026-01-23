// frontend/src/pages/RegistrationPage.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL + '/api/auth';

const initialFormState = { Name: '', Email: '', Password: '', Role: 'User', ContactNumber: '' };

const RegistrationPage = () => {
    const [formData, setFormData] = useState(initialFormState);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(''); 
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!formData.Email || !formData.Password || !formData.Name) {
            setError('Name, Email, and Password are required.');
            return;
        }

        try {
            await axios.post(`${API_BASE_URL}/register`, formData);
            
            setSuccess('Registration successful! Redirecting to login...'); 
            
            setTimeout(() => {
                navigate('/'); 
            }, 1000); 
            
            
        } catch (err) {
            setError(err.response?.data?.error || 'Registration failed. Check server status or if email is duplicated.');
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
        maxWidth: '500px', // Slightly wider for more inputs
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
        background: '#28a745', // Success Green (Register action)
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
                <h2 style={{ marginBottom: '30px', color: '#343a40' }}>✍️ User Registration</h2>
                
                {/* Error/Success Messages */}
                {error && <p style={{ color: '#dc3545', border: '1px solid #f8d7da', backgroundColor: '#f8d7da', padding: '10px', borderRadius: '6px' }}>{error}</p>}
                {success && <p style={{ color: '#28a745', border: '1px solid #d4edda', backgroundColor: '#d4edda', padding: '10px', borderRadius: '6px', fontWeight: 'bold' }}>{success}</p>}
                
                <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '15px' }}>
                    <input 
                        name="Name" 
                        value={formData.Name} 
                        onChange={handleChange} 
                        placeholder="Full Name" 
                        required 
                        style={inputStyle}
                    />
                    <input 
                        name="Email" 
                        value={formData.Email} 
                        onChange={handleChange} 
                        type="email" 
                        placeholder="Email (Used for Login)" 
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
                    <input 
                        name="ContactNumber" 
                        value={formData.ContactNumber} 
                        onChange={handleChange} 
                        placeholder="Contact Number (Optional)" 
                        style={inputStyle}
                    />
                    {/* Role Selection - Agent/Admin creation should be tightly controlled, but kept for now */}
                    <select name="Role" value={formData.Role} onChange={handleChange} style={inputStyle}>
                        <option value="User">Register as: User (Client)</option>
                        <option value="Agent">Register as: Agent </option>
                        <option value="Admin">Register as: Admin </option>
                    </select>

                    <button 
                        type="submit" 
                        style={buttonStyle}
                        onMouseEnter={(e) => e.target.style.background = '#1e7e34'}
                        onMouseLeave={(e) => e.target.style.background = '#28a745'}
                    >
                        Register Account
                    </button>
                </form>
                
                <p style={{ marginTop: '25px', fontSize: '0.9em' }}>
                    Already registered? <Link to="/" style={{ color: '#007bff', textDecoration: 'none', fontWeight: 'bold' }}>Login Here</Link>
                </p>
            </div>
        </div>
    );
};

export default RegistrationPage;