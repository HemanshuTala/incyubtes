import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.get('/me', authenticate, bookingController.getMyBookings);
router.post('/:id/cancel', authenticate, bookingController.cancelBooking);

export default router;
