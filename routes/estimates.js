const express = require("express");
const estimateController = require("../controllers/estimateController");
const { requireAuth } = require("../middleware/requireAuth");

const router = express.Router();

router.get("/", requireAuth, estimateController.getEstimates);
router.post("/", estimateController.createEstimate);

module.exports = router;
