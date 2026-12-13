import { Role } from '@prisma/client';
import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { eventController } from '../controllers/event.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.get('/', eventController.list);
router.get('/search', eventController.search);
router.get('/:id', eventController.getById);

router.post('/:id/book', authenticate, bookingController.bookEvent);

router.post('/', authenticate, requireRole(Role.ADMIN), eventController.create);
router.put('/:id', authenticate, requireRole(Role.ADMIN), eventController.update);
router.delete('/:id', authenticate, requireRole(Role.ADMIN), eventController.remove);
router.post('/:id/add-seats', authenticate, requireRole(Role.ADMIN), eventController.addSeats);

export default router;
