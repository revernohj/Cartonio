const express = require("express");
const estimateController = require("../controllers/estimateController");

const router = express.Router();

router.post("/", estimateController.createEstimate);

module.exports = router;
