const { Worker, UnrecoverableError } = require("bullmq");
const generateTests = require("../services/generationService");
const connection = {
    host: "127.0.0.1",
    port: 6379
};

const { RetryableError, NonRetryableError } = require( "../errors/errorTypes.js");

const worker = new Worker(
    "test-generation",        // name of the queue
    async (job) => {
        
    try{
       const { repoId, userId } = job.data;

  //  return await generateTests(repoId, userId);
        console.log("Processing repository:", repoId);
        console.log("Requested by user:", userId);

        return await generateTests(repoId, userId, job.id); // we send job id to check the db wheteher it has been executed already
    } catch (error) {
      


        if (error instanceof RetryableError) { throw error; } // it can be retried

        if (error instanceof NonRetryableError) { // UnrecoverableError is built in custom class, bullmq understands and marks it as failed and does not retry
            throw new UnrecoverableError(error.message);} // does not need to be retried

        // Unexpected, unclassified errors
        throw new UnrecoverableError("Unexpected generation error");
    
    }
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
