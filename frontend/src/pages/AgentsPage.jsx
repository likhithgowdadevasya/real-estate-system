// src/pages/AgentsPage.jsx
import React, { useState, useEffect } from "react";
import {
  getAgents,
  getAgentPerformance,
  getProperties,
  getTopAgents,
} from "../api/api";
import { useNavigate } from "react-router-dom";

// ======================================================================
// PROPERTY LIST PER AGENT
// ======================================================================
const AgentPropertiesList = ({ agentId, agentName, navigate, allAgents }) => {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProps = async () => {
      setLoading(true);
      try {
        const resp = await getProperties();
        setProperties(resp.data.filter((p) => p.AgentID === agentId));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (agentId) fetchProps();
  }, [agentId]);

  if (loading) return <p>Loading properties...</p>;
  if (!properties.length) return <p>No active property listings.</p>;

  return (
    <div style={{ marginTop: 20 }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))",
          gap: 15,
        }}
      >
        {properties.map((p) => (
          <div
            key={p.PropertyID}
            style={{
              border: "1px solid #ccc",
              padding: 12,
              borderRadius: 10,
              background: "#fff",
              boxShadow: "0 3px 10px rgba(0,0,0,0.1)",
            }}
          >
            {p.MainImageURL && (
              <img
                src={p.MainImageURL}
                alt={p.Address}
                style={{
                  width: "100%",
                  height: 140,
                  objectFit: "cover",
                  borderRadius: 6,
                  marginBottom: 10,
                }}
              />
            )}

            <strong style={{ fontSize: "1.1rem" }}>
              {p.Address}, {p.City}
            </strong>

            <p>RTC: <strong>{p.RTC}</strong></p>
            <p>Price: ₹{parseFloat(p.Price).toLocaleString("en-IN")}</p>
            <p>Status: {p.Status}</p>

            <p>
              Agent Contact:
              <br />
              <strong>
                {allAgents.find((a) => a.AgentID === p.AgentID)?.ContactNumber ||
                  "N/A"}
              </strong>
            </p>

            {/* VIEW PROPERTY */}
            <button
              style={{
                width: "100%",
                padding: 10,
                marginTop: 8,
                background: "#007bff",
                color: "#fff",
                border: "none",
                borderRadius: 6,
                fontWeight: "bold",
                cursor: "pointer",
                transition: "0.25s",
              }}
              onMouseEnter={(e) => (e.target.style.background = "#0056b3")}
              onMouseLeave={(e) => (e.target.style.background = "#007bff")}
              onClick={() => navigate(`/properties?highlight=${p.PropertyID}`)}
            >
              View Property
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

// ======================================================================
// MAIN AGENTS PAGE
// ======================================================================
const AgentsPage = ({ loggedInUser }) => {
  const [agents, setAgents] = useState([]);
  const [performanceData, setPerformanceData] = useState([]);
  const [topAgents, setTopAgents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [selectedAgent, setSelectedAgent] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [aRes, perfRes, topRes] = await Promise.all([
          getAgents(),
          getAgentPerformance(),
          getTopAgents(), // ⭐ NEW SUBQUERY API
        ]);

        setAgents(aRes.data);
        setPerformanceData(perfRes.data);
        setTopAgents(topRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getAgentStats = (agentId) =>
    performanceData.find((s) => s.AgentID === agentId) || {
      TotalBookings: 0,
      TotalSalesValue: 0,
    };

  return (
    <div style={{ padding: 25, maxWidth: 1300, margin: "0 auto" }}>
      <h2
        style={{
          fontSize: "2rem",
          fontWeight: "bold",
          marginBottom: 20,
          color: "#1a237e",
        }}
      >
        Professional Agent Directory
      </h2>

      {/* ================================================================
         🌟 TOP AGENTS SECTION
      ================================================================= */}
      <h3 style={{ color: "#ff9800", marginTop: 10 }}>🏆 Top Performing Agents</h3>

      <div
        style={{
          display: "flex",
          overflowX: "auto",
          gap: 20,
          paddingBottom: 15,
          marginBottom: 25,
        }}
      >
        {topAgents.map((agent, index) => (
          <div
            key={agent.AgentID}
            style={{
              minWidth: 260,
              padding: 16,
              background: "#fff8e1",
              border: "2px solid #ffb300",
              borderRadius: 10,
              boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
            }}
          >
            <h4 style={{ margin: 0 }}>
              #{index + 1} — {agent.Name}
            </h4>
            <p>Bookings: {agent.TotalBookings}</p>
            <p>
              Sales: ₹{parseFloat(agent.TotalSalesValue).toLocaleString("en-IN")}
            </p>
          </div>
        ))}
      </div>

      {/* ================================================================
         AGENT DIRECTORY LISTING
      ================================================================= */}
      {loading && <p>Loading agents...</p>}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))",
          gap: 20,
        }}
      >
        {agents.map((agent) => {
          const stats = getAgentStats(agent.AgentID);
          const isSelected = selectedAgent?.AgentID === agent.AgentID;

          return (
            <div
              key={agent.AgentID}
              onClick={() => setSelectedAgent(isSelected ? null : agent)}
              style={{
                border: isSelected ? "2px solid #007bff" : "1px solid #ccc",
                background: "#ffffff",
                padding: 18,
                borderRadius: 12,
                cursor: "pointer",
                transition: "0.25s",
                boxShadow: "0 4px 10px rgba(0,0,0,0.08)",
              }}
            >
              <h4 style={{ marginBottom: 5 }}>{agent.Name}</h4>
              <p>License: {agent.LicenseNumber}</p>
              <p>Contact: {agent.ContactNumber}</p>
              <p>Bookings: {stats.TotalBookings}</p>
              <p>
                Total Sales:{" "}
                <strong>
                  ₹{parseFloat(stats.TotalSalesValue || 0).toLocaleString("en-IN")}
                </strong>
              </p>

              {isSelected && (
                <AgentPropertiesList
                  agentId={agent.AgentID}
                  agentName={agent.Name}
                  navigate={navigate}
                  allAgents={agents}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AgentsPage;
