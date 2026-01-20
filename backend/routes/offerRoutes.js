// backend/routes/offerRoutes.js
const express = require('express');
const router = express.Router();
const offerController = require('../controllers/offerController');

router.route('/')
    .post(offerController.createOffer) // POST /api/offers
    .get(offerController.getOffers);   // GET /api/offers

router.route('/:id')
    .get(offerController.getOfferById)    // GET /api/offers/:id
    .put(offerController.updateOffer)     // PUT /api/offers/:id
    .delete(offerController.deleteOffer); // DELETE /api/offers/:id

module.exports = router;