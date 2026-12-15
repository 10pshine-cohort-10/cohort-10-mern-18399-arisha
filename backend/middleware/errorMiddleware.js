const logger = require("../config/logger");

const errorMiddleware = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    const isMalformedJson =
        err.type === "entity.parse.failed" ||
        (err instanceof SyntaxError &&
            err.status === 400 &&
            Object.prototype.hasOwnProperty.call(err, "body"));

    if (isMalformedJson) {
        logger.error({
            method: req.method,
            url: req.originalUrl,
            statusCode: 400,
            error: "Invalid JSON in request body",
        }, "Request error");
    } else {
        logger.error({
            err,
            method: req.method,
            url: req.originalUrl,
        }, "Request error");
    }

    const statusCode = err.statusCode || err.status || 500;

    const validStatusCode =
        Number.isInteger(statusCode) &&
        statusCode >= 400 &&
        statusCode <= 599;

    const finalStatusCode = validStatusCode ? statusCode : 500;

    res.status(finalStatusCode).json({
        success: false,
        message: finalStatusCode < 500
            ? (isMalformedJson
                ? "Invalid JSON in request body"
                : err.message)
            : "Internal server error"
    });
};

module.exports = errorMiddleware;
