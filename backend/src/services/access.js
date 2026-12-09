// Authorization helpers: who may see / act for which child or centre.
import { query } from '../db.js';
import { HttpError } from '../errors.js';

export function canAccessChild(user, child) {
  switch (user.role) {
    case 'admin':
      return true;
    case 'child':
      return child.user_id === user.id; // a child only sees themself
    case 'parent':
      return child.parent_id === user.id; // a parent only sees their own children
    case 'worker':
      return user.centre_id != null && child.centre_id === user.centre_id; // worker: their centre only
    default:
      return false;
  }
}

/** Loads a child and throws 400/404/403 as appropriate. */
export async function requireChildAccess(user, childId) {
  const id = Number(childId);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Invalid child id.');
  const { rows } = await query('SELECT * FROM children WHERE id = $1', [id]);
  const child = rows[0];
  if (!child) throw new HttpError(404, 'Child not found.');
  if (!canAccessChild(user, child)) throw new HttpError(403, 'You do not have access to this child.');
  return child;
}

/** Workers may only act on their own centre; admins on any. */
export function requireCentreAccess(user, centreId) {
  const id = Number(centreId);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Invalid centre id.');
  if (user.role === 'admin') return id;
  if (user.role === 'worker' && user.centre_id === id) return id;
  throw new HttpError(403, 'You do not have access to this centre.');
}
