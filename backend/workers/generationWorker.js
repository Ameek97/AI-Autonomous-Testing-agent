const { Worker } = require("bullmq");

const connection = {
    host: "127.0.0.1",
    port: 6379
};

const worker = new Worker(
    "test-generation",
    async (job) => {
        console.log("Processing job:", job.id);
        console.log("Job data:", job.data);

        // Temporary dummy processing
        await new Promise(resolve => setTimeout(resolve, 3000));

        return { success: true };
    },
    { connection }
);

worker.on("completed", (job) => {
    console.log(`Job ${job.id} completed`);
});

worker.on("failed", (job, error) => {
    console.error(`Job ${job?.id} failed:`, error.message);
});

worker.on("error", (error) => {
    console.error("Worker error:", error.message);
});

console.log("Generation worker started");
