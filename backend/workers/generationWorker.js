const { Worker } = require("bullmq");
const generateTests = require("../services/generationService");
const connection = {
    host: "127.0.0.1",
    port: 6379
};

const worker = new Worker(
    "test-generation",        // name of the queue
    async (job) => {
        
       const { repoId, userId } = job.data;

  //  return await generateTests(repoId, userId);
        console.log("Processing repository:", repoId);
        console.log("Requested by user:", userId);

        return await generateTests(repoId, userId);
    },
    { connection }
);

worker.on("completed", (job) => {
    console.log(`Job ${job.id} completed`);
});

worker.on("failed", (job, error) => {
    console.error(`Job ${job?.id} failed (${error.name}):`, error.message);
});

worker.on("error", (error) => {
    console.error("Worker error:", error.message);
});

console.log("Generation worker started");
