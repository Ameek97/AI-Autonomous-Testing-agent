const {RetryableError, NonRetryableError } = require("../errors/errorTypes.js");

// will throw either retryable error or non retryable error, these are our custom error classes

function classifyError(error, source, signal) {

    // Axios and the Gemini SDK may replace the deadline reason with a cancellation error.
    if ((source === "github" || source === "gemini") && (
        error.name === "TimeoutError" ||
        (signal?.aborted && signal.reason?.name === "TimeoutError" &&
            (error.name === "AbortError" || error.name === "CanceledError" || error.code === "ERR_CANCELED"))
    )) {
        return new RetryableError(`${source} request timed out`);
    }

    if (source === "postgres" && (
        (error.code === "57014" && error.message === "canceling statement due to statement timeout") ||
        error.message === "timeout exceeded when trying to connect" ||
        error.message === "Connection terminated due to connection timeout" ||
        error.message === "timeout expired"
    )) {
        return new RetryableError("PostgreSQL request timed out");
    }

    if (source === "github") {

        const status = error.response?.status;
        const headers = error.response?.headers || {};
        const message = error.response?.data?.message || "";

        // Invalid access token
        if (status === 401) {
            return new NonRetryableError("Invalid GitHub token"); }

        // Repository or resource not found
        if (status === 404) {
            return new NonRetryableError("GitHub resource not found");}

        // Rate limit
        if (
            status === 429 ||
            (status === 403 && (
                headers["x-ratelimit-remaining"] === "0" ||
                headers["retry-after"] ||
                message.toLowerCase().includes("rate limit")
            ))
        ) {
            return new RetryableError("GitHub rate limit exceeded");}

        // Insufficient permissions
        if (status === 403) {
            return new NonRetryableError("GitHub access forbidden"); }

        // Temporary server errors
        if (status >= 500 && status <= 599) {
            return new RetryableError("GitHub server unavailable"); }
    }

    // Temporary network errors
    const networkErrors = [
        "ECONNRESET",
        "ECONNREFUSED",
        "ETIMEDOUT",
        "ECONNABORTED",
        "EAI_AGAIN"
    ];

    if (!error.response && networkErrors.includes(error.code)) {
        return new RetryableError("Temporary network failure"); }

    // Unknown errors, we assume they are non-retryable
    return new NonRetryableError(`Unhandled ${source} error`);
}

module.exports = classifyError;
