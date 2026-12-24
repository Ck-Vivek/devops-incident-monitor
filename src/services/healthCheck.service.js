const axios = require("axios");
const pool = require("../config/database");

const checkServiceHealth = async (serviceId, userId = null) => {
    const queryText = userId
        ? `SELECT id, user_id, name, url, status FROM services WHERE id = $1 AND user_id = $2`
        : `SELECT id, user_id, name, url, status FROM services WHERE id = $1`;
    const queryParams = userId ? [serviceId, userId] : [serviceId];

    const serviceResult = await pool.query(queryText, queryParams);
    const service = serviceResult.rows[0];

    if (!service) {
        return null;
    }

    const startTime = Date.now();
    let statusCode = null;
    let isHealthy = false;
    let errorMessage = null;

    try {
        const response = await axios.get(service.url, {
            timeout: 5000,
            validateStatus: () => true
        });

        statusCode = response.status;
        isHealthy = statusCode >= 200 && statusCode < 400;

        if (!isHealthy) {
            errorMessage = `Unexpected HTTP status code: ${statusCode}`;
        }
    } catch (error) {
        isHealthy = false;
        errorMessage = error.code === "ECONNABORTED"
            ? "Request timed out after 5000ms"
            : error.message;
    }

    const responseTime = Date.now() - startTime;
    const newServiceStatus = isHealthy ? "UP" : "DOWN";

    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const healthResult = await client.query(
            `INSERT INTO health_checks
             (service_id, status_code, response_time_ms, is_healthy, error_message)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [service.id, statusCode, responseTime, isHealthy, errorMessage]
        );

        await client.query(
            `UPDATE services
             SET status = $1, updated_at = CURRENT_TIMESTAMP
             WHERE id = $2`,
            [newServiceStatus, service.id]
        );

        let incidentEvent = null;

        if (!isHealthy) {
            const activeIncident = await client.query(
                `SELECT id FROM incidents
                 WHERE service_id = $1 AND status IN ('OPEN', 'INVESTIGATING')
                 LIMIT 1`,
                [service.id]
            );

            if (activeIncident.rows.length === 0) {
                const createdIncident = await client.query(
                    `INSERT INTO incidents
                     (service_id, user_id, title, description, severity, status)
                     VALUES ($1, $2, $3, $4, $5, 'OPEN')
                     RETURNING *`,
                    [
                        service.id,
                        service.user_id,
                        `${service.name} is DOWN`,
                        `Health check failed for ${service.url}. Reason: ${errorMessage}`,
                        "CRITICAL"
                    ]
                );
                incidentEvent = { type: "CREATED", incident: createdIncident.rows[0] };
            }
        } else {
            const resolvedIncident = await client.query(
                `UPDATE incidents
                 SET status = 'RESOLVED',
                     resolution_note = COALESCE(resolution_note, 'Auto-resolved: Service recovered and responded healthy.'),
                     resolved_at = CURRENT_TIMESTAMP,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE service_id = $1 AND status IN ('OPEN', 'INVESTIGATING')
                 RETURNING *`,
                [service.id]
            );

            if (resolvedIncident.rows.length > 0) {
                incidentEvent = { type: "RESOLVED", incident: resolvedIncident.rows[0] };
            }
        }

        await client.query("COMMIT");

        return {
            healthCheck: healthResult.rows[0],
            serviceStatus: newServiceStatus,
            incidentEvent
        };
    } catch (dbError) {
        await client.query("ROLLBACK");
        throw dbError;
    } finally {
        client.release();
    }
};

module.exports = {
    checkServiceHealth
};