
const logger = require("../config/logger");

const errorMiddleware = (err, req, res, next) => {
    const isMalformedJson =
        err &&
        (
            err.type === "entity.parse.failed" ||
            (
                err instanceof SyntaxError &&
                err.status === 400 &&
                Object.prototype.hasOwnProperty.call(err, "body")
            )
        );

    // Avoid logging the original parser error because it may contain the raw request body.
    if (isMalformedJson) {
        logger.error({
            name: "SyntaxError",
            message: "Malformed JSON request body",
            method: req.method,
            url: req.originalUrl
        }, "Request error");
    } else {
        logger.error({
            err,
            method: req.method,
            url: req.originalUrl
        }, "Request error");
    }

    if (res.headersSent) {
        return next(err);
    }

    const statusCode = err?.statusCode || err?.status || 500;

    const validStatusCode =
        Number.isInteger(statusCode) &&
        statusCode >= 400 &&
        statusCode <= 599;

    const finalStatusCode = validStatusCode ? statusCode : 500;

    let message = "Internal server error";

    if (isMalformedJson) {
        message = "Invalid JSON in request body";
    } else if (
        finalStatusCode < 500 &&
        typeof err?.message === "string"
    ) {
        message = err.message;
    }

    res.status(finalStatusCode).json({
        success: false,
        message
    });
};

module.exports = errorMiddleware;
