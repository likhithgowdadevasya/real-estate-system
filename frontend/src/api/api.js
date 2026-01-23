import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL + '/api';

// USERS
export const getUsers = () => axios.get(`${API_BASE_URL}/users`);
export const createUser = (userData) => axios.post(`${API_BASE_URL}/users`, userData);
export const updateUser = (id, userData) => axios.put(`${API_BASE_URL}/users/${id}`, userData);
export const deleteUser = (id) => axios.delete(`${API_BASE_URL}/users/${id}`);

// AGENTS
export const getAgents = () => axios.get(`${API_BASE_URL}/agents`);
export const createAgent = (agentData) => axios.post(`${API_BASE_URL}/agents`, agentData);
export const updateAgent = (id, agentData) => axios.put(`${API_BASE_URL}/agents/${id}`, agentData);
export const deleteAgent = (id) => axios.delete(`${API_BASE_URL}/agents/${id}`);
export const getAgentByUserId = (userId) => axios.get(`${API_BASE_URL}/agents/user/${userId}`);
export const updateAgentProfile = (userId, profileData) => axios.put(`${API_BASE_URL}/agents/profile/${userId}`, profileData);
export const getAgentPerformance = () => axios.get(`${API_BASE_URL}/agents/performance`);

// PROPERTIES
export const getProperties = () => axios.get(`${API_BASE_URL}/properties`);
export const createProperty = (data) => axios.post(`${API_BASE_URL}/properties`, data);
export const updateProperty = (id, data) => axios.put(`${API_BASE_URL}/properties/${id}`, data);
export const deleteProperty = (id) => axios.delete(`${API_BASE_URL}/properties/${id}`);

// OFFERS
export const getOffers = () => axios.get(`${API_BASE_URL}/offers`);
export const createOffer = (data) => axios.post(`${API_BASE_URL}/offers`, data);
export const updateOffer = (id, data) => axios.put(`${API_BASE_URL}/offers/${id}`, data);
export const deleteOffer = (id) => axios.delete(`${API_BASE_URL}/offers/${id}`);

// BOOKINGS
export const getBookings = () => axios.get(`${API_BASE_URL}/bookings`);
export const getBookingsByAgentId = (agentId) => axios.get(`${API_BASE_URL}/bookings/agent/${agentId}`);
export const getBookingsByUserId = (userId) => axios.get(`${API_BASE_URL}/bookings/user/${userId}`);
export const createBooking = (data) => axios.post(`${API_BASE_URL}/bookings`, data);
export const updateBooking = (id, data) => axios.put(`${API_BASE_URL}/bookings/${id}`, data);
export const deleteBooking = (id) => axios.delete(`${API_BASE_URL}/bookings/${id}`);
export const cancelBooking = (id, userId) =>
    axios.post(`${API_BASE_URL}/bookings/cancel/${id}`, { userId });

// ADMIN
export const startBackup = () => axios.post(`${API_BASE_URL}/admin/backup`);
export const listBackups = () => axios.get(`${API_BASE_URL}/admin/backups`);
export const restoreBackup = (filename) =>
    axios.post(`${API_BASE_URL}/admin/restore`, { filename });

// OPTIONAL: If you truly need properties with status, implement correctly
export const getPropertiesWithStatus = () =>
    axios.get(`${API_BASE_URL}/properties/with-status`);

// OPTIONAL: Fix getAllBookings
export const getAllBookings = () =>
    axios.get(`${API_BASE_URL}/bookings`);

export const getTopAgents = () => axios.get(`${API_BASE_URL}/agents/top/list`);

