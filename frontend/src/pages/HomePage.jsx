// src/pages/HomePage.jsx  (UPDATED FINAL VERSION)
import React, { useState, useEffect } from 'react';
import { 
    getProperties, 
    getAgents,
    getAgentPerformance,
    createProperty,
    createBooking,
    getAgentByUserId, 
    updateAgentProfile,
    
} from '../api/api';
import { useNavigate } from 'react-router-dom';


// ----------------- UI STYLES -----------------
const inputStyle = { 
    padding: '10px', 
    border: '1px solid #ced4da', 
    borderRadius: '6px', 
    width: '100%', 
    boxSizing: 'border-box' 
};

const initialPropertyForm = {
    Address: '',
    City: '',
    Type: 'Commercial',
    Status: 'Available',
    Price: '',
    AreaValue: '',
    AreaUnit: 'sq ft',
    AgentID: '',
    MainImageURL: '',
    RTC: '',
    hasOffer: false,
    DiscountPercentage: '',
    OfferStartDate: new Date().toISOString().split('T')[0],
    OfferEndDate: new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0],
    Terms: '',
    Description: ''
};


// ----------------------------------------------------
// AGENT PROFILE FORM
// ----------------------------------------------------
const AgentProfileUpdateForm = ({ loggedInUser, agentProfile, onProfileUpdate }) => {
    
    const isLicensePending = agentProfile?.LicenseNumber?.startsWith('PENDING-');
    const isCommissionPending = parseFloat(agentProfile?.CommissionRate) === 0.00;

    const [formData, setFormData] = useState({
        LicenseNumber: isLicensePending ? '' : agentProfile?.LicenseNumber || '',
        CommissionRate: isCommissionPending ? '' : String(agentProfile?.CommissionRate || 0.00)
    });

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = e => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async e => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const commissionRate = parseFloat(formData.CommissionRate);
        if (!formData.LicenseNumber || commissionRate <= 0 || isNaN(commissionRate)) {
            setError('License number and valid commission (>0) are required.');
            setLoading(false);
            return;
        }

        try {
            await updateAgentProfile(loggedInUser.UserID, {
                LicenseNumber: formData.LicenseNumber,
                CommissionRate: commissionRate
            });

            alert("Profile updated successfully! You may now add properties.");
            onProfileUpdate();

        } catch (err) {
            setError(err.response?.data?.error || 'Failed to update agent profile.');
        }

        setLoading(false);
    };

    return (
        <div style={{ padding:20, border:'2px solid orange', borderRadius:10, background:'#fff3e0' }}>
            <h3>Complete Agent Profile</h3>

            {error && <p style={{ color:'red' }}>{error}</p>}

            <form onSubmit={handleSubmit} style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <input value={loggedInUser.Name} disabled style={{ ...inputStyle, background:'#eee' }} />
                <input value={loggedInUser.Email} disabled style={{ ...inputStyle, background:'#eee' }} />

                <input 
                    name="LicenseNumber" 
                    value={formData.LicenseNumber} 
                    onChange={handleChange} 
                    placeholder="License Number"
                    style={inputStyle}
                />

                <input 
                    name="CommissionRate" 
                    value={formData.CommissionRate} 
                    onChange={handleChange} 
                    type="number"
                    step="0.01"
                    placeholder="Commission Rate (%)"
                    style={inputStyle}
                />

                <button type="submit" style={{ gridColumn:'span 2', padding:12, background:'#ff9800', color:'#fff', border:'none', borderRadius:6 }}>
                    {loading ? 'Saving...' : 'Save Profile'}
                </button>
            </form>
        </div>
    );
};




// ----------------------------------------------------
// MAIN HOMEPAGE COMPONENT
// ----------------------------------------------------
const HomePage = ({ loggedInUser }) => {

    const [properties, setProperties] = useState([]);
    const [agents, setAgents] = useState([]);
    const [performance, setPerformance] = useState([]);
    const [agentProfile, setAgentProfile] = useState(null);

    const [loading, setLoading] = useState(true);
    const [isAddingProperty, setIsAddingProperty] = useState(false);
    const [newPropertyData, setNewPropertyData] = useState(initialPropertyForm);

    const navigate = useNavigate();


    // ----------------------------------------------------
    // LOAD PROPERTIES + AGENTS + PERFORMANCE
    // ----------------------------------------------------
    const fetchData = async () => {
        setLoading(true);

        try {
            const [propsRes, agentsRes, perfRes] = await Promise.all([
                getProperties(),
                getAgents(),
                getAgentPerformance()
            ]);

            setProperties(propsRes.data);
            setAgents(agentsRes.data);
            setPerformance(perfRes.data);

            if (loggedInUser?.Role === 'Agent') {
                try {
                    const profileRes = await getAgentByUserId(loggedInUser.UserID);
                    setAgentProfile(profileRes.data);
                    setNewPropertyData(prev => ({
                        ...prev,
                        AgentID: profileRes.data.AgentID
                    }));

                } catch {
                    setAgentProfile({
                        LicenseNumber: "PENDING",
                        CommissionRate: 0,
                        Name: loggedInUser.Name,
                        AgentID: 0
                    });
                }
            }

        } catch (err) {
            console.error("Failed to fetch initial data:", err);
        }

        setLoading(false);
    };

    useEffect(() => {
        fetchData();
    }, [loggedInUser]);



    // ----------------------------------------------------
    // DERIVED LISTS FOR USER HOMEPAGE
    // ----------------------------------------------------
    const top5Agents = performance
        .sort((a, b) => b.TotalBookings - a.TotalBookings)
        .slice(0, 5)
        .map(stat => {
            const agent = agents.find(a => a.AgentID === stat.AgentID);
            return { ...agent, ...stat };
        })
        .filter(a => a); 

    const offeredProperties = properties
        .filter(p => p.DiscountPercentage > 0)
        .slice(0, 5);



    // ----------------------------------------------------
    // HANDLERS FOR NEW PROPERTY FORM
    // ----------------------------------------------------
    const handlePropertyChange = e => {
        const { name, value, type, checked } = e.target;
        setNewPropertyData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };


    const handlePropertySubmit = async e => {
        e.preventDefault();

        const price = parseFloat(newPropertyData.Price);
        const areaVal = parseFloat(newPropertyData.AreaValue);

        if (!newPropertyData.Address || !newPropertyData.City || isNaN(price) || price <= 0 || isNaN(areaVal) || areaVal <= 0) {
            alert("Address, City, Price, and Area are required.");
            return;
        }

        if (!newPropertyData.RTC.trim()) {
            alert("RTC is required and must be unique.");
            return;
        }

        // try {
        //     const res = await checkRTC(newPropertyData.RTC);
        //     if (res.data.exists) {
        //         alert("RTC already exists! Enter a unique RTC value.");
        //         return;
        //     }
        // } catch {
        //     alert("Unable to verify RTC. Try again.");
        //     return;
        // }

        const finalArea = `${areaVal} ${newPropertyData.AreaUnit}`;

        const payload = {
            Address: newPropertyData.Address,
            City: newPropertyData.City,
            Type: newPropertyData.Type,
            Status: newPropertyData.Status,
            Price: price,
            Area: finalArea,
            AgentID: agentProfile.AgentID,
            MainImageURL: newPropertyData.MainImageURL || null,
            RTC: newPropertyData.RTC,
            DiscountPercentage: newPropertyData.hasOffer ? parseFloat(newPropertyData.DiscountPercentage) : 0,
            OfferStartDate: newPropertyData.hasOffer ? newPropertyData.OfferStartDate : null,
            OfferEndDate: newPropertyData.hasOffer ? newPropertyData.OfferEndDate : null,
            Terms: newPropertyData.hasOffer ? newPropertyData.Terms : null,
            Description: newPropertyData.hasOffer ? newPropertyData.Description : null
        };

        try {
            await createProperty(payload);
            alert("Property added successfully!");
            setIsAddingProperty(false);
            setNewPropertyData(initialPropertyForm);
            fetchData();

        } catch (err) {
            alert("Failed to add property: " + (err.response?.data?.error || err.message));
        }
    };


    // ----------------------------------------------------
    // BOOKING HANDLER
    // ----------------------------------------------------
    const handleBookNowClick = (property) => {
        navigate(`/properties?highlight=${property.PropertyID}`);
    };


    // ----------------------------------------------------
    // RENDER Agent Panel (for Agents)
    // ----------------------------------------------------
    const RenderAgentAddForm = () => {
        if (loggedInUser?.Role !== 'Agent') return null;

        const isAgentComplete =
            agentProfile &&
            !agentProfile.LicenseNumber.startsWith("PENDING") &&
            parseFloat(agentProfile.CommissionRate) > 0;

        if (!isAgentComplete) {
            return (
                <AgentProfileUpdateForm 
                    loggedInUser={loggedInUser}
                    agentProfile={agentProfile}
                    onProfileUpdate={fetchData}
                />
            );
        }

        if (!isAddingProperty) {
            return (
                <div style={{ padding:20, border:'1px solid #007bff', marginBottom:20, borderRadius:8 }}>
                    <h3>Agent Panel</h3>
                    <p>License: {agentProfile.LicenseNumber}</p>
                    <p>Commission: {agentProfile.CommissionRate}%</p>

                    <button 
                        onClick={() => setIsAddingProperty(true)}
                        style={{ padding:10, background:'#007bff', color:'#fff', border:'none', borderRadius:6 }}
                    >
                        + Add Property
                    </button>
                </div>
            );
        }

        return (
            <div style={{ padding:20, border:'2px solid #28a745', background:'#e6ffec', borderRadius:10, marginBottom:20 }}>
                <h3>Add New Property</h3>

                <form onSubmit={handlePropertySubmit}
                      style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>

                    {/* ALL YOUR ORIGINAL FIELDS UNCHANGED */}
                    <input name="MainImageURL" value={newPropertyData.MainImageURL}
                        onChange={handlePropertyChange}
                        placeholder="Image URL (optional)"
                        style={{ ...inputStyle, gridColumn:'span 2' }}
                    />

                    <input name="Price" value={newPropertyData.Price} onChange={handlePropertyChange}
                        type="number" step="0.01" placeholder="Price"
                        style={inputStyle} required
                    />

                    <div style={{ display:'flex', gap:6 }}>
                        <input name="AreaValue" value={newPropertyData.AreaValue}
                            onChange={handlePropertyChange}
                            type="number" step="0.01" placeholder="Area Value"
                            style={{ ...inputStyle, width:'60%' }} required
                        />
                        <select name="AreaUnit" value={newPropertyData.AreaUnit} onChange={handlePropertyChange}
                            style={{ ...inputStyle, width:'40%' }}>
                            <option value="sq ft">sq ft</option>
                            <option value="sq m">sq m</option>
                            <option value="Acres">Acres</option>
                        </select>
                    </div>

                    <input name="Address" value={newPropertyData.Address}
                        onChange={handlePropertyChange}
                        placeholder="Address" required
                        style={{ ...inputStyle, gridColumn:'span 2' }}
                    />

                    <input name="City" value={newPropertyData.City}
                        onChange={handlePropertyChange}
                        placeholder="City" required
                        style={inputStyle}
                    />

                    <select
    name="Type"
    value={newPropertyData.Type}
    onChange={handlePropertyChange}
    style={inputStyle}
>
   
    
    <option value="Commercial">Commercial</option>
   
    <option value="Farm House">Farm House</option>
    <option value="Commercial Shop">Commercial Shop</option>
   
    <option value="Land / Plot">Land / Plot</option>
    <option value="Agricultural Land">Agricultural Land</option>
   
</select>

                    <input 
                        name="RTC"
                        value={newPropertyData.RTC}
                        onChange={handlePropertyChange}
                        placeholder="RTC Number (Unique Required)"
                        required
                        style={{ ...inputStyle, gridColumn:'span 2' }}
                    />

                    <div style={{ gridColumn:'span 2', display:'flex', alignItems:'center' }}>
                        <input type="checkbox" name="hasOffer"
                            checked={newPropertyData.hasOffer}
                            onChange={handlePropertyChange}
                            style={{ marginRight:10 }}
                        />
                        <label><b>Include Offer?</b></label>
                    </div>

                    {newPropertyData.hasOffer && (
                        <>
                            <input name="DiscountPercentage"
                                value={newPropertyData.DiscountPercentage}
                                onChange={handlePropertyChange}
                                type="number" step="0.01" placeholder="Discount %"
                                style={inputStyle}
                            />

                            <div>Start:
                                <input name="OfferStartDate"
                                    value={newPropertyData.OfferStartDate}
                                    onChange={handlePropertyChange}
                                    type="date"
                                    style={inputStyle}
                                />
                            </div>

                            <div>End:
                                <input name="OfferEndDate"
                                    value={newPropertyData.OfferEndDate}
                                    onChange={handlePropertyChange}
                                    type="date"
                                    style={inputStyle}
                                />
                            </div>

                            <textarea name="Description"
                                value={newPropertyData.Description}
                                onChange={handlePropertyChange}
                                placeholder="Offer Description"
                                style={{ ...inputStyle, gridColumn:'span 2' }}
                            />

                            <textarea name="Terms"
                                value={newPropertyData.Terms}
                                onChange={handlePropertyChange}
                                placeholder="Offer Terms"
                                style={{ ...inputStyle, gridColumn:'span 2' }}
                            />
                        </>
                    )}

                    <button type="submit" style={{ padding:12, background:'#28a745', color:'#fff', border:'none', borderRadius:6 }}>
                        Save Property
                    </button>

                    <button type="button" onClick={() => setIsAddingProperty(false)}
                        style={{ padding:12, background:'#6c757d', color:'#fff', border:'none', borderRadius:6 }}>
                        Cancel
                    </button>

                </form>
            </div>
        );
    };



    // ----------------------------------------------------
    // RENDER User Homepage (Top Agents + Offered Properties)
    // ----------------------------------------------------
    const RenderUserDashboard = () => {
        if (loggedInUser?.Role !== "User") return null;

        return (
            <>
                {/* ----------------------------- */}
                {/* TOP 5 AGENTS SECTION */}
                {/* ----------------------------- */}
                <h2>Top 5 Professional Agents</h2>
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))",
                        gap: 20,
                        marginTop: 10,
                    }}
                >
                    {top5Agents.map((agent) => (
                        <div
                            key={agent.AgentID}
                            style={{
                                border: "1px solid #ddd",
                                padding: 16,
                                borderRadius: 8,
                                cursor: "pointer",
                            }}
                            onClick={() =>
                                navigate(`/agents?highlight=${agent.AgentID}`)
                            }
                        >
                            <h4>{agent.Name}</h4>
                            <p>License: {agent.LicenseNumber}</p>
                            <p>Bookings: {agent.TotalBookings}</p>
                            <p>
                                Total Sales: ₹
                                {parseFloat(agent.TotalSalesValue || 0).toLocaleString(
                                    "en-IN"
                                )}
                            </p>
                        </div>
                    ))}
                </div>

                {/* ----------------------------- */}
                {/* TOP OFFERED PROPERTIES */}
                {/* ----------------------------- */}
                <h2 style={{ marginTop: 30 }}>Top 5 Offered Properties</h2>

                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))",
                        gap: 20,
                    }}
                >
                    {offeredProperties.map((p) => (
                        <div key={p.PropertyID} style={{ border: "1px solid #ddd", padding: 16, borderRadius: 8 }}>
                            <img
                                src={p.MainImageURL || "https://placehold.co/300x150"}
                                style={{
                                    width: "100%",
                                    height: 150,
                                    objectFit: "cover",
                                    borderRadius: 6,
                                }}
                            />

                            <h4>{p.Address}, {p.City}</h4>

                            <p>RTC: <b>{p.RTC}</b></p>
                            <p>Price: ₹{parseFloat(p.Price).toLocaleString("en-IN")}</p>
                            <p>Discount: {p.DiscountPercentage}%</p>

                            <button
                                onClick={() => handleBookNowClick(p)}
                                style={{
                                    padding: 10,
                                    background: "#007bff",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: 6,
                                    width: "100%",
                                    marginTop: 10,
                                }}
                            >
                                Book Now
                            </button>
                        </div>
                    ))}
                </div>
            </>
        );
    };



    // ----------------------------------------------------
    // RENDER FULL PROPERTY LIST (FOR ALL ROLES)
    // ----------------------------------------------------
    // ----------------------------------------------------
// RENDER FULL PROPERTY LIST (ONLY UNBOOKED PROPERTIES)
// ----------------------------------------------------
// FILTER ONLY NON-BOOKED PROPERTIES
// ----------------------------------------------------
const RenderPropertyList = () => {

    // Properties are considered booked when BookingStatus = "Ongoing"
    const availableProps = properties.filter(
        p => p.BookingStatus !== "Ongoing"
    );

    return (
        <div style={{ marginTop: 20 }}>
            <h3>Available Properties ({availableProps.length})</h3>

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))",
                    gap: 20,
                }}
            >
                {availableProps.map((p) => (
                    <div
                        key={p.PropertyID}
                        style={{
                            border: "1px solid #ddd",
                            borderRadius: 8,
                            padding: 16,
                        }}
                    >
                        <img
                            src={p.MainImageURL || "https://placehold.co/300x150"}
                            alt={p.Address}
                            style={{
                                width: "100%",
                                height: 150,
                                objectFit: "cover",
                                borderRadius: 6,
                            }}
                        />

                        <h4>{p.Address}, {p.City}</h4>

                        <p>RTC: <b>{p.RTC}</b></p>

                        <p>Price: ₹{parseFloat(p.Price).toLocaleString("en-IN")}</p>

                        <p>Agent Contact: <b>{p.AgentContact}</b></p>

                        <button
                            onClick={() => handleBookNowClick(p)}
                            style={{
                                padding: 8,
                                background: "#007bff",
                                color: "#fff",
                                border: "none",
                                borderRadius: 6,
                                width: "100%",
                                marginTop: 10
                            }}
                        >
                            View / Book
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};





    // ----------------------------------------------------
    // FINAL PAGE RENDER
    // ----------------------------------------------------
    return (
        <div style={{ padding: 20, maxWidth: 1200, margin: "0 auto" }}>
            <h1>Welcome, {loggedInUser?.Name}</h1>

            {loading ? (
                <p>Loading...</p>
            ) : (
                <>
                    {/* Agent UI section */}
                    {RenderAgentAddForm()}

                    {/* User UI section */}
                    {RenderUserDashboard()}

                    {/* Full property list */}
                    {RenderPropertyList()}
                </>
            )}
        </div>
    );
};

export default HomePage;
