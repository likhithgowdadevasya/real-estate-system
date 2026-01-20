import React, { useState, useEffect } from 'react';
    import { startBackup, listBackups, restoreBackup } from '../api/api';

    const AdminPage = ({ loggedInUser }) => {
       if (!loggedInUser || !loggedInUser.Role) {
        return <div>Loading user details or access check...</div>;
    }

    const [backups, setBackups] = useState([]);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

        const fetchBackups = async () => {
            try {
                const response = await listBackups();
                setBackups(response.data);
            } catch (err) {
                setError('Failed to list backups. Check backend filesystem access.');
            }
        };

        useEffect(() => {
            fetchBackups();
        }, []);

        const handleAction = async (action, filename = null) => {
            setMessage('');
            setError('');
            setLoading(true);
            try {
                let response;
                if (action === 'backup') {
                    response = await startBackup();
                } else if (action === 'restore') {
                    if (!filename) throw new Error("Filename required for restore.");
                    if (!window.confirm(`WARNING: This will DESTROY all current data and restore from ${filename}. Proceed?`)) return;
                    response = await restoreBackup(filename);
                }
                
                setMessage(response.data.message);
                fetchBackups(); // Refresh list after action
            } catch (err) {
                setError(err.response?.data?.error || err.message);
            } finally {
                setLoading(false);
            }
        };

       if (loggedInUser.Role !== 'Admin') {
        return <div style={{ color: 'red', padding: '30px', textAlign: 'center' }}>Access Denied. Only Administrators can view this page.</div>;
    }

        return (
            <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
                <h2>🔑 Database Administration Panel</h2>

                {loading && <p style={{ color: 'blue' }}>Processing request...</p>}
                {message && <p style={{ color: 'green', fontWeight: 'bold' }}>Success: {message}</p>}
                {error && <p style={{ color: 'red', border: '1px solid red', padding: '10px' }}>Error: {error}</p>}
                
                <div style={{ border: '1px solid #ccc', padding: '20px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between' }}>
                    <h3>Create Backup</h3>
                    <button 
                        onClick={() => handleAction('backup')} 
                        disabled={loading}
                        style={{ padding: '10px 20px', background: '#007bff', color: 'white', border: 'none' }}
                    >
                        {loading && message.includes('Backup') ? 'Backing Up...' : 'Run Full Backup'}
                    </button>
                </div>

                <h3>Available Backups (.sql files)</h3>
                <ul style={{ listStyleType: 'none', padding: 0 }}>
                    {backups.length === 0 ? (
                        <p>No backup files found.</p>
                    ) : (
                        backups.map(file => (
                            <li key={file} style={{ 
                                borderBottom: '1px dotted #ddd', 
                                padding: '10px 0', 
                                display: 'flex', 
                                justifyContent: 'space-between', 
                                alignItems: 'center'
                            }}>
                                <span>{file}</span>
                                <button 
                                    onClick={() => handleAction('restore', file)} 
                                    disabled={loading}
                                    style={{ padding: '5px 10px', background: '#dc3545', color: 'white', border: 'none' }}
                                >
                                    Restore
                                </button>
                            </li>
                        ))
                    )}
                </ul>
            </div>
        );
    };

    export default AdminPage;