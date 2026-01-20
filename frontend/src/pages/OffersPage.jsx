// frontend/src/pages/OffersPage.jsx
import React, { useState, useEffect } from 'react';
import { getOffers, getBookings } from '../api/api';
import { useNavigate } from 'react-router-dom';

// ---------------- OFFER CARD ----------------
const OfferCard = ({ offer, navigate }) => {

    // Convert to Indian Rupee
    const originalPrice = parseFloat(offer.PropertyPrice) || 0;

    let discountValue = 0;
    if (offer.DiscountAmount > 0) {
        discountValue = parseFloat(offer.DiscountAmount);
    } else if (offer.DiscountPercentage > 0) {
        discountValue = originalPrice * (offer.DiscountPercentage / 100);
    }

    const finalPrice = originalPrice - discountValue;

    const cardColor = offer.DiscountPercentage >= 10 ? '#fff3e0' : '#e3f2fd';
    const duration = `${offer.StartDate.split('T')[0]} to ${offer.EndDate.split('T')[0]}`;

    // Redirect to PropertiesPage with highlight
    const handleView = () => navigate(`/properties?highlight=${offer.PropertyID}`);

    return (
        <div
            style={{
                border: '1px solid #ff9800',
                borderRadius: '8px',
                padding: '20px',
                backgroundColor: cardColor,
                boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
                transition: 'transform 0.2s',
                cursor: 'pointer'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = "translateY(-5px)"}
            onMouseLeave={(e) => e.currentTarget.style.transform = "translateY(0)"}
        >
            <h3 style={{ color: '#e65100' }}>
                🔥 {offer.DiscountAmount > 0
                        ? `₹${discountValue.toLocaleString('en-IN')} OFF`
                        : `${offer.DiscountPercentage}% OFF`}
            </h3>

            <h4>{offer.PropertyAddress || 'N/A'}</h4>
            <p>
                <strong>Agent:</strong> {offer.AgentName || 'Managed Property'}
            </p>

            <hr />

            <p style={{ textDecoration: "line-through", color: "#777" }}>
                Original Price: ₹{originalPrice.toLocaleString('en-IN')}
            </p>

            <p style={{ fontSize: "1.3em", fontWeight: "bold", color: "#28a745" }}>
                Final Price: ₹{finalPrice.toLocaleString('en-IN')}
            </p>

            <p><strong>Duration:</strong> {duration}</p>

            <button
                onClick={handleView}
                style={{
                    marginTop: "15px",
                    width: "100%",
                    padding: "10px",
                    backgroundColor: "#ff9800",
                    color: "white",
                    border: "none",
                    borderRadius: "5px"
                }}
            >
                View Property & Claim Offer
            </button>
        </div>
    );
};

// ---------------- MAIN COMPONENT ----------------
const OffersPage = () => {
    const [offers, setOffers] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);

    const navigate = useNavigate();

    // FETCH OFFERS + BOOKINGS
    const fetchData = async () => {
        try {
            setLoading(true);
            const [offersRes, bookingsRes] = await Promise.all([
                getOffers(),
                getBookings()
            ]);

            setOffers(offersRes.data);
            setBookings(bookingsRes.data);

        } catch (err) {
            console.error("Offer fetch failed:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    if (loading) return <p style={{ padding: 20 }}>Loading offers...</p>;

    // FILTER 1 → hide expired offers
    const activeOffers = offers.filter(o => new Date(o.EndDate) >= new Date());

    // FILTER 2 → hide completed-booking properties
    const offersNotCompleted = activeOffers.filter((offer) => {
        const booking = bookings.find(b => b.PropertyID === offer.PropertyID);

        if (!booking) return true; // property never booked → show offer

        return booking.Status !== "Completed"; // hide only if Completed
    });

    return (
        <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
            
            <h2 style={{ borderBottom: '2px solid #ff9800', paddingBottom: '5px' }}>
                🌟 Property Offers ({offersNotCompleted.length} Active)
            </h2>

            {offersNotCompleted.length === 0 ? (
                <p>No active offers available right now.</p>
            ) : (
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                        gap: '25px',
                        marginTop: '20px'
                    }}
                >
                    {offersNotCompleted.map(offer => (
                        <OfferCard
                            key={offer.OfferID}
                            offer={offer}
                            navigate={navigate}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default OffersPage;
