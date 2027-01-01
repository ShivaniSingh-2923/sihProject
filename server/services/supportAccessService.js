export const ASSIGNMENT_STATUSES = Object.freeze(['PENDING', 'ACTIVE', 'DECLINED', 'WITHDRAWN', 'ENDED']);

export const isSupportUser = (user) => user?.role === 'DOCTOR' && user?.doctor_verification_status === 'VERIFIED';

export const getAssignment = (database, supportUserId, victimUserId) => database.prepare(`
  SELECT a.*, v.anonymous_user_id
  FROM support_assignments a
  JOIN victim_profiles v ON v.user_id = a.victim_user_id
  WHERE a.support_user_id = ? AND a.victim_user_id = ? AND a.status = 'ACTIVE'
`).get(supportUserId, victimUserId);

export const getAssignedCases = (database, supportUserId) => database.prepare(`
  SELECT a.id AS assignment_id, a.victim_user_id, a.status, a.created_at, a.updated_at,
    v.anonymous_user_id, u.display_name
  FROM support_assignments a
  JOIN victim_profiles v ON v.user_id = a.victim_user_id
  JOIN users u ON u.id = a.victim_user_id
  WHERE a.support_user_id = ? AND a.status = 'ACTIVE'
  ORDER BY a.updated_at DESC, a.id DESC
`).all(supportUserId);

export const getVictimAssignmentRequests = (database, victimUserId) => database.prepare(`
  SELECT a.id, a.status, a.created_at, a.updated_at,
    u.display_name AS doctor_name, dp.specialization
  FROM support_assignments a
  JOIN users u ON u.id = a.support_user_id
  JOIN doctor_profiles dp ON dp.user_id = u.id
  WHERE a.victim_user_id = ? AND a.status IN ('PENDING', 'ACTIVE', 'DECLINED', 'WITHDRAWN')
  ORDER BY a.created_at DESC, a.id DESC
`).all(victimUserId);

export const createAdminAssignment = (database, supportUserId, victimUserId, timestamp) => {
  const supportUser = database.prepare(`
    SELECT u.id
    FROM users u
    JOIN doctor_profiles dp ON dp.user_id = u.id
    WHERE u.id = ? AND u.role = 'DOCTOR' AND u.is_active = 1 AND dp.verification_status = 'VERIFIED'
  `).get(supportUserId);
  if (!supportUser) return { error: 'Verified support personnel was not found.' };
  const victim = database.prepare("SELECT id FROM users WHERE id = ? AND role = 'VICTIM' AND is_active = 1").get(victimUserId);
  if (!victim) return { error: 'Victim was not found.' };
  const existing = database.prepare('SELECT * FROM support_assignments WHERE support_user_id = ? AND victim_user_id = ?').get(supportUserId, victimUserId);
  if (existing) {
    if (existing.status === 'ACTIVE') return { assignment: existing, created: false };
    database.prepare("UPDATE support_assignments SET status = 'PENDING', created_at = ?, updated_at = ? WHERE id = ?").run(timestamp, timestamp, existing.id);
    return { assignment: database.prepare('SELECT * FROM support_assignments WHERE id = ?').get(existing.id), created: false };
  }
  const result = database.prepare(`
    INSERT INTO support_assignments (victim_user_id, support_user_id, status, created_at, updated_at)
    VALUES (?, ?, 'PENDING', ?, ?)
  `).run(victimUserId, supportUserId, timestamp, timestamp);
  return { assignment: database.prepare('SELECT * FROM support_assignments WHERE id = ?').get(result.lastInsertRowid), created: true };
};

export const updateVictimAssignmentConsent = (database, victimUserId, assignmentId, action, timestamp) => {
  const transitions = {
    accept: { from: 'PENDING', to: 'ACTIVE' },
    decline: { from: 'PENDING', to: 'DECLINED' },
    withdraw: { from: 'ACTIVE', to: 'WITHDRAWN' }
  };
  const transition = transitions[action];
  if (!transition) return { error: 'A valid consent action is required.', statusCode: 400 };
  const assignment = database.prepare('SELECT * FROM support_assignments WHERE id = ? AND victim_user_id = ?').get(assignmentId, victimUserId);
  if (!assignment) return { error: 'Assignment request was not found.', statusCode: 404 };
  if (assignment.status !== transition.from) return { error: 'This consent action is not available for the current assignment status.', statusCode: 409 };
  if (action === 'accept') {
    const availableDoctor = database.prepare(`
      SELECT u.id
      FROM users u
      JOIN doctor_profiles dp ON dp.user_id = u.id
      WHERE u.id = ? AND u.role = 'DOCTOR' AND u.is_active = 1 AND dp.verification_status = 'VERIFIED'
    `).get(assignment.support_user_id);
    if (!availableDoctor) return { error: 'This professional is no longer available for assignment.', statusCode: 409 };
  }
  const result = database.prepare(`
    UPDATE support_assignments SET status = ?, updated_at = ?
    WHERE id = ? AND victim_user_id = ? AND status = ?
  `).run(transition.to, timestamp, assignmentId, victimUserId, transition.from);
  if (result.changes !== 1) return { error: 'This consent action is not available for the current assignment status.', statusCode: 409 };
  return { assignment: database.prepare('SELECT * FROM support_assignments WHERE id = ?').get(assignmentId) };
};

export const serializeAssignment = (assignment) => ({
  id: assignment.id || assignment.assignment_id,
  victim_user_id: assignment.victim_user_id,
  anonymous_user_id: assignment.anonymous_user_id,
  status: assignment.status,
  created_at: assignment.created_at,
  updated_at: assignment.updated_at
});