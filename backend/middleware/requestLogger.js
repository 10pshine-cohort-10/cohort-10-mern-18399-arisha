
const pinoHttp = require("pino-http");
const logger = require("../config/logger");

const requestLogger = pinoHttp({
    logger,
    autoLogging: true,

    customErrorMessage: (req, res, error) => {
        if (error && error.type === "entity.parse.failed") {
            return "Malformed JSON request";
        }

        return "Request errored";
    },

    customErrorObject: (req, res, error, result) => {
        if (error && error.type === "entity.parse.failed") {
            return {
                ...result,
                err: {
                    type: "SyntaxError",
                    message: "Malformed JSON request body"
                }
            };
        }

        return result;
    }
});

module.exports = requestLogger;
