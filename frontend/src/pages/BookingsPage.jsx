import React, { useState, useEffect } from 'react';
import { 
    getBookings, 
    getBookingsByAgentId, 
    getBookingsByUserId, 
    getAgents, 
    cancelBooking,
    updateBooking
} from '../api/api';

const DUMMY_USER = { Role: 'User', UserID: 0 };

const BookingsPage = ({ loggedInUser = DUMMY_USER }) => {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [agentProfile, setAgentProfile] = useState(null);

    const userRole = loggedInUser?.Role;
    const isUser = userRole === 'User';
    const isAgent = userRole === 'Agent';
    const isAdmin = userRole === 'Admin';
    const isManagement = isAgent || isAdmin;

    // -------------------------
    // Helper – Display Status
    // -------------------------
    const getDisplayStatus = (booking) => {
        if (booking.Status === 'Cancelled')
            return { status: 'Cancelled', payment: 'Refunded/N/A' };

        if (booking.PaymentDetails === 'Paid' || booking.Status === 'Completed')
            return { status: 'Completed', payment: 'Paid' };

        return { status: 'Ongoing', payment: 'Pending' };
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'Completed': return 'blue';
            case 'Ongoing': return 'orange';
            case 'Cancelled': return 'red';
            default: return 'gray';
        }
    };

    // -------------------------
    // Fetch Data Based on Role
    // -------------------------
    const fetchData = async () => {
        setLoading(true);
        setError('');

        if (!loggedInUser?.UserID) {
            setError("User ID is missing. Please log in.");
            setBookings([]);
            setLoading(false);
            return;
        }

        try {
            let fetched = [];

            if (isAdmin) {
                fetched = (await getBookings()).data;

            } else if (isAgent) {
                const agents = (await getAgents()).data;
                const currentAgent = agents.find(a => a.UserID === loggedInUser.UserID);

                if (!currentAgent) {
                    setError("Agent profile not found. Please complete your details on the Home Page.");
                } else {
                    setAgentProfile(currentAgent);
                    fetched = (await getBookingsByAgentId(currentAgent.AgentID)).data;
                }

            } else if (isUser) {
                fetched = (await getBookingsByUserId(loggedInUser.UserID)).data;
            }

            setBookings(fetched);

        } catch (err) {
            console.error("Booking fetch error:", err);
            setError("Failed to fetch bookings. Ensure backend services are running.");
        }

        setLoading(false);
    };

    useEffect(() => {
        if (loggedInUser?.UserID) fetchData();
    }, [loggedInUser]);

    // -------------------------
    // User Cancel Booking
    // -------------------------
    const handleCancelBooking = async (bookingId, bookingDate) => {
        if (!isUser || !loggedInUser?.UserID) return;

        const bookingTime = new Date(bookingDate).getTime();
        const now = Date.now();
        const limit = 48 * 60 * 60 * 1000;

        if (now - bookingTime > limit) {
            alert("Cancellation window expired. Only allowed within 48 hours.");
            return;
        }

        if (!window.confirm("Are you sure you want to cancel this booking?")) return;

        try {
            await cancelBooking(bookingId, loggedInUser.UserID);
            alert(`Booking ID ${bookingId} cancelled successfully.`);
            fetchData();
        } catch (err) {
            console.error("Cancellation error:", err);
            alert("Cancellation failed: " + (err.response?.data?.error || "Unknown error"));
        }
    };

    // -------------------------
    // Agent Mark Payment Paid
    // -------------------------
    const handlePaymentDone = async (booking) => {
        if (!isAgent) return;

        const { payment } = getDisplayStatus(booking);
        if (payment === 'Paid') {
            alert("Payment already marked as paid.");
            return;
        }

        if (!window.confirm(`Mark Booking ID ${booking.BookingID} as Paid?`)) return;

        try {
            await updateBooking(booking.BookingID, {
                ...booking,
                paymentDoneByAgent: true
            });

            alert(`Booking ${booking.BookingID} marked as paid.`);
            fetchData();
        } catch (err) {
            console.error("Payment update error:", err);
            alert("Payment update failed: " + (err.response?.data?.error || "Unknown error"));
        }
    };

    const getTitle = () => {
        if (isAdmin) return "Global Booking Overview (Admin)";
        if (isAgent) return `Bookings for My Properties (${agentProfile?.Name || loggedInUser.Name})`;
        if (isUser) return "My Booking History";
        return "Booking Records";
    };

    if (loading) return <div>Loading bookings data...</div>;

    return (
        <div style={{ padding: 20, maxWidth: 1200, margin: "0 auto" }}>
            <h2>🗓️ {getTitle()}</h2>

            {error && (
                <p style={{ color: "red", border: "1px solid red", padding: 10 }}>
                    Error: {error}
                </p>
            )}

            {bookings.length === 0 ? (
                <p>No booking records found.</p>
            ) : (
                <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))",
                    gap: 20,
                    marginTop: 20
                }}>
                    {bookings.map(booking => {
                        const { status, payment } = getDisplayStatus(booking);

                        const within48hrs =
                            Date.now() - new Date(booking.BookingDate).getTime()
                            < (48 * 60 * 60 * 1000);

                        const isCancellable =
                            isUser && status === "Ongoing" && within48hrs;

                        const canMarkPaid =
                            isAgent &&
                            status === "Ongoing" &&
                            booking.AgentID === agentProfile?.AgentID;

                        return (
                            <div key={booking.BookingID}
                                style={{
                                    border: `1px solid ${status === 'Cancelled' ? '#f44336' : '#007bff'}`,
                                    background: status === 'Cancelled' ? '#ffebee' : '#e6f7ff',
                                    padding: 20,
                                    borderRadius: 8,
                                    boxShadow: "0 4px 6px rgba(0,0,0,0.1)"
                                }}>
                                <h4 style={{ color: "#007bff" }}>
                                    Booking ID: {booking.BookingID}
                                </h4>

                                <div style={{ borderBottom: "1px dashed #ccc", paddingBottom: 10, marginBottom: 10 }}>
                                    <strong>Property:</strong> {booking.PropertyAddress}<br />
                                    <strong>Agent:</strong> {booking.AgentName}
                                </div>

                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5, fontSize: "0.9em" }}>
                                    <div><strong>Buyer:</strong> {booking.UserName}</div>
                                    <div><strong>Date:</strong> {booking.BookingDate.split("T")[0]}</div>
                                    <div><strong>Duration:</strong> {booking.Duration} Days</div>

                                    <div>
                                        <strong>Status:</strong>
                                        <strong style={{ color: getStatusColor(status), marginLeft: 5 }}>
                                            {status}
                                        </strong>
                                    </div>

                                    <div style={{ gridColumn: "span 2" }}>
                                        <strong>Payment:</strong>{" "}
                                        <strong style={{ color: payment === "Paid" ? "green" : "#dc3545" }}>
                                            {payment}
                                        </strong>
                                    </div>

                                    <div style={{ gridColumn: "span 2" }}>
                                        <strong>Payment Notes:</strong> {booking.PaymentDetails}
                                    </div>
                                </div>

                                {(isManagement || isCancellable) && (
                                    <div style={{ marginTop: 15, textAlign: "right", borderTop: "1px solid #ccc", paddingTop: 10 }}>
                                        
                                        {canMarkPaid && (
                                            <button
                                                onClick={() => handlePaymentDone(booking)}
                                                style={{
                                                    padding: "8px 15px",
                                                    background: "#007bff",
                                                    color: "white",
                                                    border: "none",
                                                    borderRadius: 4,
                                                    cursor: "pointer",
                                                    marginRight: 10
                                                }}>
                                                Mark Payment Paid
                                            </button>
                                        )}

                                        {isCancellable ? (
                                            <button
                                                onClick={() => handleCancelBooking(booking.BookingID, booking.BookingDate)}
                                                style={{
                                                    padding: "8px 15px",
                                                    background: "#dc3545",
                                                    color: "white",
                                                    border: "none",
                                                    borderRadius: 4,
                                                    cursor: "pointer"
                                                }}>
                                                Cancel Booking
                                            </button>
                                        ) : (
                                            <button disabled style={{ padding: 6, background: "#ccc", border: "none" }}>
                                                Action Unavailable
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default BookingsPage;
