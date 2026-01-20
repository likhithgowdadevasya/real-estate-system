// src/pages/PropertiesPage.jsx
import React, { useState, useEffect } from "react";
import {
    getProperties,
    updateProperty,
    deleteProperty,
    getAgents,
    createBooking,
    getBookings
} from "../api/api";

import { useNavigate, useLocation } from "react-router-dom";

import "./PropertiesPage.css";
import "./EditPropertyBox.css";

// INITIAL FORM STATE
const initialFormState = {
    Address: "",
    City: "",
    Type: "Apartment",
    Status: "Available",
    Price: 0.0,
    AreaValue: 0.0,
    AreaUnit: "sq.ft",
    AgentID: "",
    MainImageURL: "",
    RTC: ""
};

// -----------------------------------------------------------
// BOOKING CONFIRMATION MODAL
// -----------------------------------------------------------
const BookingConfirmationModal = ({
    property,
    loggedInUser,
    onClose,
    onConfirmBooking,
    agentName,
    agentLicense
}) => {
    if (!property) return null;

    const originalPrice = parseFloat(property.Price) || 0;
    let discountValue = 0;
    let finalPrice = originalPrice;

    if (property.OfferID) {
        if (property.DiscountAmount > 0)
            discountValue = parseFloat(property.DiscountAmount);
        else if (property.DiscountPercentage > 0)
            discountValue =
                originalPrice * (parseFloat(property.DiscountPercentage) / 100);

        finalPrice = originalPrice - discountValue;
    }

    return (
        <div className="modal-overlay">
            <div className="modal-box">
                <h3>Confirm Booking</h3>
                <p className="modal-title">
                    <strong>{property.Address}, {property.City}</strong>
                </p>

                <p>Original Price: ₹{originalPrice.toLocaleString()}</p>
                <p><strong>Final Price: ₹{finalPrice.toLocaleString()}</strong></p>

                <p>Agent: {agentName} (License: {agentLicense})</p>

                <div className="modal-actions">
                    <button className="btn-cancel" onClick={onClose}>Cancel</button>
                    <button className="btn-confirm" onClick={() => onConfirmBooking(property)}>
                        Confirm Booking
                    </button>
                </div>
            </div>
        </div>
    );
};

// -----------------------------------------------------------
// MAIN PAGE
// -----------------------------------------------------------
const PropertiesPage = ({ loggedInUser }) => {

    const [properties, setProperties] = useState([]);
    const [agents, setAgents] = useState([]);
    const [bookings, setBookings] = useState([]);

    const [formData, setFormData] = useState(initialFormState);
    const [editingId, setEditingId] = useState(null);

    const [modalProperty, setModalProperty] = useState(null);
    const [highlightedPropertyId, setHighlightedPropertyId] = useState(null);

    const [loading, setLoading] = useState(true);

    const navigate = useNavigate();
    const location = useLocation();

    // FETCH DATA
    const fetchData = async () => {
        setLoading(true);
        try {
            const [propRes, agentRes, bookRes] = await Promise.all([
                getProperties(),
                getAgents(),
                getBookings()
            ]);

            setProperties(propRes.data);
            setAgents(agentRes.data);
            setBookings(bookRes.data);
        } catch (err) {
            console.error("Load Failed:", err);
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchData();

        const params = new URLSearchParams(location.search);
        const highlightId = params.get("highlight");

        if (highlightId) {
            const id = parseInt(highlightId);
            setHighlightedPropertyId(id);

            setTimeout(() => {
                document.getElementById(`property-${id}`)?.scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });
            }, 200);
        }
    }, [location.search]);

    // FORM CHANGE HANDLER
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: name === "Price" || name === "AreaValue" ? parseFloat(value) : value
        }));
    };

    // UPDATE PROPERTY
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!editingId) return;

        const finalArea = `${formData.AreaValue} ${formData.AreaUnit}`;
        const payload = { ...formData, Area: finalArea };

        try {
            await updateProperty(editingId, payload);
            alert("Property updated successfully.");
            setEditingId(null);
            setFormData(initialFormState);
            fetchData();
        } catch (err) {
            console.error(err);
            alert("Error updating property.");
        }
    };

    // *** FIXED BOOKING STATUS DETECTION ***
    const getPropertyBookingStatus = (id) => {
        const booking = bookings.find(
            (b) => Number(b.PropertyID) === Number(id)
        );
        return booking ? booking.Status : null;
    };

    // EDIT BUTTON CLICK
    const handleEditClick = (property) => {
        const agent = agents.find((a) => a.UserID === loggedInUser.UserID);

        if (loggedInUser.Role !== "Admin" && property.AgentID !== agent?.AgentID) {
            alert("You can edit only your own listings.");
            return;
        }

        if (getPropertyBookingStatus(property.PropertyID) === "Ongoing") {
            alert("This property is booked. Editing disabled.");
            return;
        }

        setEditingId(property.PropertyID);

        const [areaValue, ...units] = (property.Area || "0 sq.ft").split(" ");
        const areaUnit = units.join(" ") || "sq.ft";

        setFormData({
            Address: property.Address,
            City: property.City,
            Type: property.Type,
            Status: property.Status,
            Price: parseFloat(property.Price),
            AreaValue: parseFloat(areaValue),
            AreaUnit: areaUnit,
            AgentID: property.AgentID,
            MainImageURL: property.MainImageURL,
            RTC: property.RTC
        });

        setTimeout(() => {
            document.getElementById("edit-property-box")?.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        }, 150);
    };

    // DELETE PROPERTY
    const handleDelete = async (id) => {
        if (getPropertyBookingStatus(id) === "Ongoing") {
            alert("This property is booked. Cannot delete.");
            return;
        }

        if (!window.confirm("Are you sure you want to delete this property?"))
            return;

        try {
            await deleteProperty(id);
            alert("Property deleted.");
            fetchData();
        } catch (err) {
            console.error(err);
        }
    };

    // BOOK PROPERTY
    const handleBookingClick = (property) => {
        if (loggedInUser?.Role !== "User") {
            alert("Only users can book properties.");
            return;
        }
        setModalProperty(property);
    };

    // CONFIRM BOOKING
    const handleConfirmBooking = async (property) => {
        setModalProperty(null);

        const data = {
            UserID: loggedInUser.UserID,
            PropertyID: property.PropertyID,
            AgentID: property.AgentID,
            OfferID: property.OfferID || null,
            BookingDate: new Date().toISOString().split("T")[0],
            Status: "Ongoing",
            PaymentDetails: "Pending",
            Duration: 1
        };

        try {
            await createBooking(data);
            alert("Booking successful.");
            fetchData();
            navigate("/bookings");
        } catch (err) {
            console.error(err);
            alert("Booking failed.");
        }
    };

    // HIDE COMPLETED PROPERTIES
    const visibleProperties = properties.filter(
        (p) => getPropertyBookingStatus(p.PropertyID) !== "Completed"
    );

    if (loading) return <div className="loading">Loading Properties...</div>;

    // -----------------------------------------------------------
    // RENDER UI
    // -----------------------------------------------------------
    return (
        <div className="properties-container">
            <h2 className="page-title">🏘️ Property Listings</h2>

            {/* MODAL */}
            {modalProperty && (
                <BookingConfirmationModal
                    property={modalProperty}
                    loggedInUser={loggedInUser}
                    agentName={agents.find((a) => a.AgentID === modalProperty.AgentID)?.Name}
                    agentLicense={agents.find((a) => a.AgentID === modalProperty.AgentID)?.LicenseNumber}
                    onClose={() => setModalProperty(null)}
                    onConfirmBooking={handleConfirmBooking}
                />
            )}

            {/* EDIT BOX */}
            {editingId && (
                <div id="edit-property-box" className="edit-box-container">
                    <h3 className="edit-box-title">✏️ Edit Property</h3>

                    <form onSubmit={handleSubmit}>
                        <div className="edit-grid">
                            <input className="edit-input" name="Address" value={formData.Address} onChange={handleChange} placeholder="Address" />
                            <input className="edit-input" name="City" value={formData.City} onChange={handleChange} placeholder="City" />
                            <input className="edit-input" name="Price" type="number" value={formData.Price} onChange={handleChange} placeholder="Price" />
                            <input className="edit-input" name="AreaValue" type="number" value={formData.AreaValue} onChange={handleChange} placeholder="Area Value" />
                            <select className="edit-input" name="AreaUnit" value={formData.AreaUnit} onChange={handleChange}>
                                <option value="sq.ft">sq.ft</option>
                                <option value="sq.m">sq.m</option>
                                <option value="acres">acres</option>
                            </select>
                            <input className="edit-input" name="RTC" value={formData.RTC} onChange={handleChange} placeholder="RTC Number" />
                            <input className="edit-input" name="MainImageURL" value={formData.MainImageURL} onChange={handleChange} placeholder="Image URL" />
                        </div>

                        <div className="edit-btn-row">
                            <button className="save-btn">Save Changes</button>
                            <button type="button" className="cancel-btn" onClick={() => setEditingId(null)}>Cancel</button>
                        </div>
                    </form>
                </div>
            )}

            {/* PROPERTY GRID */}
            <div className="property-grid">
                {visibleProperties.map((p) => {
                    const isBooked = p.BookingStatus === "Ongoing";


                    const isBookable =
                        loggedInUser?.Role === "User" &&
                        !isBooked &&
                        p.Status === "Available";

                    const canManage =
                        (loggedInUser.Role === "Admin" ||
                            agents.find((a) => a.UserID === loggedInUser.UserID)?.AgentID === p.AgentID) &&
                        !isBooked;

                    let areaValue = "0", areaUnit = "sq.ft";

                    if (p.Area) {
                        const parts = p.Area.split(" ");
                        areaValue = parts[0] || "0";
                        areaUnit = parts[1] || "sq.ft";
                    }

                    return (
                        <div
                            key={p.PropertyID}
                            id={`property-${p.PropertyID}`}
                            className={`property-card ${p.PropertyID === highlightedPropertyId ? "highlight-card" : ""}`}
                        >
                            {p.MainImageURL && (
                                <img src={p.MainImageURL} alt={p.Address} className="property-img" />
                            )}

                            <h4 className="property-title">{p.Address}, {p.City}</h4>
                            <p className="property-rtc">RTC: <strong>{p.RTC}</strong></p>

                            <div className={`status-badge ${isBooked ? "booked" : "available"}`}>
                                {isBooked ? "Booked" : "Available"}
                            </div>

                            <p className="property-price">
                                Price: <strong>₹{parseFloat(p.Price).toLocaleString()}</strong>
                            </p>

                            <p className="property-area">
                                Area: <strong>{areaValue} {areaUnit}</strong>
                            </p>

                            <p>Agent: <strong>{p.AgentName}</strong></p>
                            <p>Contact: <strong>{p.AgentContact}</strong></p>

                            <div className="property-btn-group">
                                {/* USER BOOK BUTTON */}
                                {isBookable ? (
                                    <button className="btn-primary" onClick={() => handleBookingClick(p)}>
                                        Book This Property
                                    </button>
                                ) : isBooked ? (
                                    <span className="btn-disabled">Booked</span>
                                ) : (
                                    <span className="btn-notbookable">Not Bookable</span>
                                )}

                                {/* AGENT MANAGEMENT BUTTONS */}
                                {canManage ? (
                                    <>
                                        <button className="btn-edit" onClick={() => handleEditClick(p)}>Edit</button>
                                        <button className="btn-delete" onClick={() => handleDelete(p.PropertyID)}>Delete</button>
                                    </>
                                ) : (
                                    isBooked && <span className="booked-msg">Booked — Not Editable</span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

        </div>
    );
};

export default PropertiesPage;
