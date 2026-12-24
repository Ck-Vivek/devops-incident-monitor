const cron = require("node-cron");
const pool = require("../config/database");
const { checkServiceHealth } = require("../services/healthCheck.service");

let isRunning = false;

const runScheduledHealthChecks = async () => {
  if (isRunning) {
    return;
  }

  isRunning = true;

  try {
    const result = await pool.query(`SELECT id, name FROM services`);
    const services = result.rows;

    for (const service of services) {
      try {
        const outcome = await checkServiceHealth(service.id);

        if (outcome?.incidentEvent?.type === "CREATED") {
          console.log(
            `[ALERT] Incident CREATED for ${service.name} (ID: ${service.id})`,
          );
        } else if (outcome?.incidentEvent?.type === "RESOLVED") {
          console.log(
            `[RECOVERY] Incident RESOLVED for ${service.name} (ID: ${service.id})`,
          );
        }
      } catch (err) {
        console.error(
          `[uptime.worker] Error checking ${service.name} (ID: ${service.id}):`,
          err.message,
        );
      }
    }
  } catch (dbError) {
    console.error("[uptime.worker] Failed to fetch services:", dbError.message);
  } finally {
    isRunning = false;
  }
};

const startUptimeWorker = (schedule = "*/1 * * * *") => {
  cron.schedule(schedule, runScheduledHealthChecks);
  console.log(`[uptime.worker] Started with schedule "${schedule}"`);
};

module.exports = {
  startUptimeWorker,
  runScheduledHealthChecks,
};
