const express = require("express");
const getJobStatus = require("../controllers/getJobStatus");
const protect = require("../middleware/protect");

const router = express.Router();

router.get("/:jobId", getJobStatus);

module.exports = router;