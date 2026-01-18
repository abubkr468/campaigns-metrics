const { Router } = require('express');
const { handleGetGoogleCampaigns, handleGetShopifyCampaigns, handleGetMetaCampaigns } = require('../controllers/campaigns.controller');

const router = Router();

router.get('/google', handleGetGoogleCampaigns);

router.get('/meta', handleGetMetaCampaigns);

router.get('/shopify', handleGetShopifyCampaigns);

module.exports = router;


