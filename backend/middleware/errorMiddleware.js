
const logger = require("../config/logger");

const errorMiddleware = (err, req, res, next) => {
    logger.error({
        err,
        method: req.method,
        url: req.originalUrl
    }, "Request error");

    if (res.headersSent) {
        return next(err);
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
            ? err.message
            : "Internal server error"
    });
};

module.exports = errorMiddleware;
