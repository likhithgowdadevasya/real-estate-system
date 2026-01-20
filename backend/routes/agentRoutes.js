// backend/routes/agentRoutes.js
const express = require('express');
const router = express.Router();
const agentController = require('../controllers/agentController');

// ============================================================================
// ⭐ STATIC ROUTES MUST COME BEFORE DYNAMIC ROUTES
// ============================================================================

// 1️⃣ GET Agent Performance (Already implemented)
router.get('/performance', agentController.getAgentPerformance);  
// GET /api/agents/performance

// 2️⃣ GET Top Agents (SUBQUERY IMPLEMENTATION)
// NEW ROUTE — MUST COME BEFORE '/:id'
router.get('/top/list', agentController.getTopAgents);
// GET /api/agents/top/list



// ============================================================================
// BASE ROUTES FOR AGENT CRUD
// ============================================================================

// 3️⃣ GET all agents / CREATE agent
router.route('/')
    .post(agentController.createAgent)   // POST /api/agents
    .get(agentController.getAgents);     // GET /api/agents


// ============================================================================
// AGENT PROFILE ROUTES
// ============================================================================

// 4️⃣ GET agent by user ID
router.get('/user/:userId', agentController.getAgentByUserId);

// 5️⃣ UPDATE agent profile (mandatory completion)
router.put('/profile/:userId', agentController.updateAgentProfile);


// ============================================================================
// DYNAMIC ROUTES — MUST APPEAR LAST
// ============================================================================

// 6️⃣ GET/UPDATE/DELETE agent by AgentID
router.route('/:id')
    .get(agentController.getAgentById)      // GET /api/agents/:id
    .put(agentController.updateAgent)       // PUT /api/agents/:id
    .delete(agentController.deleteAgent);   // DELETE /api/agents/:id


module.exports = router;
