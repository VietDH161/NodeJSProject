import cron from 'node-cron';
import { Op } from 'sequelize';
import { VerificationToken } from '../../database/models/VerificationToken.model';

export function scheduleAuthCleanup(): void {
  cron.schedule('0 * * * *', async () => {
    try {
      const count = await VerificationToken.destroy({
        where: { expiresAt: { [Op.lt]: new Date() } },
      });
      if (count > 0) {
        console.log(`[Cleanup] Removed ${count} expired verification token(s)`);
      }
    } catch (err) {
      console.error('[Cleanup] Token cleanup failed:', err);
    }
  });

  console.log('[Cron] Auth cleanup scheduled (every hour)');
}
