const generationQueue = require("../queues/generationQueue");

const getJobStatus = async (req, res) => {
    try {
        const { jobId } = req.params;

        console.log("Fetching the job status");

        const job = await generationQueue.getJob(jobId);

        if (!job || String(job.data.userId) !== String(req.user.id)) {
            return res.status(404).json({
                message: "Job not found" }); }

        console.log(job);
        const status = await job.getState();

        return res.status(200).json({
            jobId: job.id,
            status,
            progress: job.progress,
            result: status === "completed" ? job.returnvalue : null,
            message: status === "failed" ? "Generation failed" : null });

    } catch (error) {
        console.error("Failed to retrieve job status:", error.message);

        return res.status(500).json({
            message: "Failed to retrieve job status"});

    }
};

module.exports = getJobStatus;