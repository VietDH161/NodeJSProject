import { Op, WhereOptions } from 'sequelize';

export interface CursorPaginationOptions {
  lastId?: number;
  take?: number;
  maxTake?: number;
}

export function buildCursorWhere(lastId?: number): WhereOptions {
  if (!lastId) return {};
  return { id: { [Op.lt]: lastId } };
}

export function normalizeTake(take?: number, maxTake = 20): number {
  const parsed = Number(take) || maxTake;
  return Math.min(parsed, maxTake);
}
