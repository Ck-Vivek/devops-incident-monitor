const pool = require("../config/database");

const getUserIncidents = async (userId, filters = {}) => {
  const conditions = ["i.user_id=$1"];
  const params = [userId];

  if (filters.status) {
    params.push(filters.status.toUpperCase());
    conditions.push(`i.status=$${params.length}`);
  }

  if (filters.severity) {
    params.push(filters.severity.toUpperCase());
    conditions.push(`i.severity=$${params.length}`);
  }

  const query = `
    SELECT 
    i.*,
    s.url AS service_url
    FROM incidents i
    JOIN services s ON i.service_id=s.id
    WHERE ${conditions.join("AND")}
    ORDER BY i.created_at DESC
    `;
  const result = await pool.query(query, params);
  return result.rows;
};

const getIncidentById = async (incidentId, userId) => {
  const result = await pool.query(
    `SELECT 
        i.*,
        s.name AS service_name,
        s.url AS service_url
        FROM incidents i
        JOIN services s ON i.service_id=s.id
        WHERE i.id =$1 AND i.user_id=$2`,
    [incidentId, userId],
  );
  return result.rows[0] || null;
};

const updateIncident = async (incidentId, userId, updates = {}) => {
  const existingResult = await pool.query(
    `SELECT * FROM incidents WHERE id = $1 AND user_id = $2`,
    [incidentId, userId],
  );

  const existing = existingResult.rows[0];
  if (!existing) {
    return null;
  }

  const nextStatus = updates.status
    ? updates.status.toUpperCase()
    : existing.status;
  const nextAssignedTo =
    updates.assigned_to !== undefined
      ? updates.assigned_to
      : existing.assigned_to;
  const nextResolutionNote =
    updates.resolution_note !== undefined
      ? updates.resolution_note
      : existing.resolution_note;

  const nextResolvedAt =
    nextStatus === "RESOLVED" ? existing.resolved_at || new Date() : null;

  const result = await pool.query(
    `UPDATE incidents
     SET status = $1,
         assigned_to = $2,
         resolution_note = $3,
         resolved_at = $4,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $5 AND user_id = $6
     RETURNING *`,
    [
      nextStatus,
      nextAssignedTo,
      nextResolutionNote,
      nextResolvedAt,
      incidentId,
      userId,
    ],
  );

  return result.rows[0];
};

module.exports = {
  getUserIncidents,
  getIncidentById,
  updateIncident,
};
