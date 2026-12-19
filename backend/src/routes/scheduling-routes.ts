import { Router, type RequestHandler } from 'express';
import { prisma } from '../config/prisma.js';
import { verifySessionUser } from '../config/auth.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { schedulingService, SchedulingError } from '../services/scheduling-service.js';
export function createSchedulingRouter(service = schedulingService, auth: RequestHandler = authenticate(verifySessionUser, prisma.appUser)) {
  const router = Router();
  router.use('/api/scheduling', auth, requireRole('TUTOR'));
  const handle = (operation: (tutorId: string, req: Parameters<RequestHandler>[0]) => Promise<unknown>, status = 200): RequestHandler => async (req, res) => {
    try {
      if (req.method === 'POST' && (!req.body || typeof req.body !== 'object' || Array.isArray(req.body))) throw new SchedulingError(400, 'VALIDATION_ERROR', 'JSON object is required.');
      const result = await operation(res.locals.profile!.id, req);
      return res.status(status).json(JSON.parse(JSON.stringify(result, (_key, value) => typeof value === 'bigint' ? value.toString() : value)));
    } catch (error) {
      if (error instanceof SchedulingError) return res.status(error.status).json({ error: { code: error.code, message: error.message } });
      console.error('Scheduling request failed:', error);
      return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Unable to save the schedule.' } });
    }
  };
  router.get('/api/scheduling/lessons/:id/history', handle((id, req) => service.history(id, req.params.id as string)));
  router.get('/api/scheduling/lessons', handle((id, req) => service.list(id, req.query.from as string, req.query.to as string)));
  router.post('/api/scheduling/classes/:id/preview', handle((id, req) => service.preview(id, req.params.id as string, req.body)));
  router.post('/api/scheduling/classes/:id/lessons', handle((id, req) => service.create(id, req.params.id as string, req.body), 201));
  router.post('/api/scheduling/lessons/:id/reschedule', handle((id, req) => service.reschedule(id, req.params.id as string, req.body)));
  router.post('/api/scheduling/lessons/:id/cancel', handle((id, req) => service.cancel(id, req.params.id as string, req.body)));
  router.post('/api/scheduling/lessons/:id/make-up', handle((id, req) => service.makeup(id, req.params.id as string, req.body), 201));
  return router;
}
export const schedulingRouter = createSchedulingRouter();
