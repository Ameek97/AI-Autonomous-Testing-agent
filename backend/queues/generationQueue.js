const { Queue } = require("bullmq");

const connection = {
    host: "127.0.0.1",
    port: 6379
};

const generationQueue = new Queue("test-generation", {
    connection
});

module.exports = generationQueue;
