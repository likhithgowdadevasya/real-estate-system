// frontend/src/pages/UsersPage.jsx
import React, { useState, useEffect } from 'react';
import { getUsers, createUser, updateUser, deleteUser } from '../api/api.js';

const initialFormState = {
  Name: '',
  Email: '',
  Role: 'User', // Default role
  ContactNumber: '',
  Password: '' 
};

// Global Input Style (for consistency)
const inputStyle = {
    padding: '10px',
    border: '1px solid #ced4da',
    borderRadius: '6px',
    width: '100%',
    boxSizing: 'border-box',
    marginBottom: '0', // Controlled by gap in grid
};

const UsersPage = ({ loggedInUser }) => {
  const [users, setUsers] = useState([]);
  const [formData, setFormData] = useState(initialFormState);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const currentUserRole = loggedInUser?.Role;
  const currentUserId = loggedInUser?.UserID;
  const canPerformCRUD = currentUserRole === 'Admin';
  const canViewData = currentUserRole === 'Admin' || currentUserRole === 'Agent'; 

  // Fetch All Users (Read)
  const fetchUsers = async () => {
    if (!canViewData) return; 

    setLoading(true);
    setError('');
    try {
      const response = await getUsers();
      
      const rawUsers = Array.isArray(response.data) ? response.data : [];
      // Filter out 'Agent' users and the currently logged-in user
      const nonAgentUsers = rawUsers.filter(user => user.Role !== 'Agent');
      
      setUsers(nonAgentUsers); 
    } catch (err) {
      setError('Failed to fetch users. Is the backend running on port 5000?');
      console.error("Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [loggedInUser]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Handle Create/Update
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canPerformCRUD) {
      alert("Permission denied. Only Administrators can modify user data.");
      return;
    }
    setError('');

    // Ensure the role being created is not 'Agent'
    if (formData.Role === 'Agent') {
        alert("Agent profiles must be created or registered via the dedicated Agent workflow.");
        return;
    }

    if (!formData.Name || !formData.Email || (!editingId && !formData.Password)) {
      alert("Name, Email, and Password (for creation) are required!");
      return;
    }

    try {
      const dataToSend = editingId && !formData.Password 
        ? { ...formData, Password: undefined } 
        : formData;

      if (editingId) {
        await updateUser(editingId, dataToSend);
      } else {
        await createUser(dataToSend);
      }
      
      setFormData(initialFormState);
      setEditingId(null);
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Operation failed.');
    }
  };

  // Handle Edit button click
  const handleEditClick = (user) => {
    if (!canPerformCRUD) {
        alert("Permission denied. Only Administrators can modify user data.");
        return;
    }
    setEditingId(user.UserID);
    setFormData({ 
        Name: user.Name, 
        Email: user.Email, 
        Role: user.Role, 
        ContactNumber: user.ContactNumber || '',
        Password: '' // Always clear password field on edit
    });
  };

  // Handle Delete
  const handleDelete = async (id) => {
    if (!canPerformCRUD) {
        alert("Permission denied. Only Administrators can delete user data.");
        return;
    }
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    
    setError('');
    try {
      await deleteUser(id);
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Deletion failed. Check foreign key constraints.');
    }
  };


  if (!canViewData) {
    return <div style={{ padding: '20px', color: 'red' }}>Access Denied: Only Admins and Agents can view User Management data.</div>;
  }
  
  if (loading) return <div style={{ padding: '20px' }}>Loading user data...</div>;
  
  // Filter out the currently logged-in user from the list
  const filteredUsers = users.filter(user => user.UserID !== currentUserId);

  return (
    <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto', fontFamily: 'Arial, sans-serif' }}>
      
      {/* HEADER */}
      <h2 style={{ borderBottom: '2px solid #007bff', paddingBottom: '10px', color: '#007bff' }}>
          👤 User Management ({editingId ? 'Edit' : 'Add'})
      </h2>

      {error && <p style={{ color: 'red', border: '1px solid red', padding: '10px' }}>Error: {error}</p>}

      {/* --- User Form (CRUD is restricted to Admin only) --- */}
      {canPerformCRUD && (
        <form onSubmit={handleSubmit} style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(4, 1fr)', // Using 4 columns for tighter packing
            gap: '15px', 
            padding: '25px', 
            border: '2px solid #007bff', 
            borderRadius: '8px',
            marginBottom: '30px',
            backgroundColor: '#f0f8ff'
        }}>
          <h4 style={{ gridColumn: 'span 4', margin: 0, paddingBottom: '10px', borderBottom: '1px solid #ccc' }}>
              {editingId ? `Editing User ID: ${editingId}` : 'Create New User'}
          </h4>

          <input name="Name" value={formData.Name} onChange={handleChange} placeholder="Name" required style={inputStyle} />
          <input name="Email" value={formData.Email} onChange={handleChange} type="email" placeholder="Email" required style={inputStyle} />
          
          <select name="Role" value={formData.Role} onChange={handleChange} required style={inputStyle}>
            <option value="User">User</option>
            <option value="Admin">Admin</option>
          </select>

          <input name="ContactNumber" value={formData.ContactNumber} onChange={handleChange} placeholder="Contact Number" style={inputStyle} />
          
          {/* Password is required for creation, optional/reset on update */}
          {!editingId && (
            <input name="Password" value={formData.Password} onChange={handleChange} type="password" placeholder="Password (Required)" required style={inputStyle} />
          )}
          
          <button type="submit" style={{ gridColumn: editingId ? 'span 2' : 'span 4', background: '#28a745', color: 'white', padding: '10px', border: 'none', borderRadius: '6px' }}>
              {editingId ? 'Save Changes' : 'Create User'}
          </button>
          
          {(editingId && canPerformCRUD) && (
            <button type="button" onClick={() => { setEditingId(null); setFormData(initialFormState); }} style={{ gridColumn: 'span 2', background: '#f44336', color: 'white', padding: '10px', border: 'none', borderRadius: '6px' }}>
              Cancel Edit
            </button>
          )}
        </form>
      )}
      
      {/* --- User List (Read) --- */}
      <h3 style={{ borderBottom: '2px solid #343a40', paddingBottom: '5px' }}>Current Users ({filteredUsers.length})</h3>
      
      <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 10px' }}>
        <thead>
          <tr style={{ background: '#343a40', color: 'white' }}>
            <th style={{ padding: '12px', textAlign: 'left', borderRadius: '6px 0 0 0' }}>ID</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Name</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Role</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Email</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Contact</th>
            {canPerformCRUD && <th style={{ padding: '12px', textAlign: 'center', borderRadius: '0 6px 0 0' }}>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {filteredUsers.map(user => ( 
            <tr key={user.UserID} style={{ backgroundColor: '#fff', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
              <td style={{ padding: '15px 12px', border: '1px solid #dee2e6', borderRight: 'none', borderTop: 'none', borderBottom: 'none', fontWeight: 'bold' }}>{user.UserID}</td>
              <td style={{ padding: '15px 12px', border: '1px solid #dee2e6', borderTop: 'none', borderBottom: 'none', fontWeight: 'bold' }}>{user.Name}</td>
              <td style={{ padding: '15px 12px', border: '1px solid #dee2e6', borderTop: 'none', borderBottom: 'none', color: user.Role === 'Admin' ? 'darkred' : 'green' }}>{user.Role}</td>
              <td style={{ padding: '15px 12px', border: '1px solid #dee2e6', borderTop: 'none', borderBottom: 'none' }}>{user.Email}</td>
              <td style={{ padding: '15px 12px', border: '1px solid #dee2e6', borderTop: 'none', borderBottom: 'none' }}>{user.ContactNumber}</td>
              
              {/* Actions are restricted to Admin */}
              {canPerformCRUD && (
                <td style={{ padding: '15px 12px', textAlign: 'center', border: '1px solid #dee2e6', borderLeft: 'none', borderTop: 'none', borderBottom: 'none' }}>
                  <button onClick={() => handleEditClick(user)} style={{ marginRight: '8px', padding: '6px 12px', background: '#ffc107', color: 'black', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Edit</button>
                  <button onClick={() => handleDelete(user.UserID)} style={{ padding: '6px 12px', background: '#f44336', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Delete</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default UsersPage;