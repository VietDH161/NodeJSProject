import { Router } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { authenticate } from '../../common/guards/authenticate';
import { requireRoles } from '../../common/guards/roles';
import { validateBody } from '../../common/utils/validate';
import { Role } from '../../enums';
import * as ctrl from './payment.controller';
import { CreatePaymentDto } from './dto/payment.dto';

export const paymentRouter = Router();

// VNPay IPN — no JWT, must come before /:id to avoid route conflict
paymentRouter.post('/vnpay-ipn',    asyncHandler(ctrl.vnpayIpn));
paymentRouter.get ('/vnpay-return', asyncHandler(ctrl.vnpayReturn));

// Auth required routes
paymentRouter.post('/',    authenticate, requireRoles(Role.CUSTOMER), validateBody(CreatePaymentDto), asyncHandler(ctrl.createPayment));
paymentRouter.get ('/',    authenticate, asyncHandler(ctrl.findAll));
paymentRouter.get ('/:id', authenticate, asyncHandler(ctrl.findOne));
