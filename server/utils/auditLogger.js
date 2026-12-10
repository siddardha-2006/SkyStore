import AuditLog from '../models/AuditLog.js';

export const recordAuditLog = async ({ actorId, action, targetType, targetId = null, details = {}, req = null }) => {
  try {
    await AuditLog.create({
      actorId,
      action,
      targetType,
      targetId,
      details,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '',
    });
  } catch (err) {
    console.error('AuditLog write error:', err.message);
  }
};
