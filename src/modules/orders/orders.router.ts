import { Router } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { authenticate } from '../../common/guards/authenticate';
import { requireRoles } from '../../common/guards/roles';
import { validateBody } from '../../common/utils/validate';
import { Role } from '../../enums';
import * as ctrl from './orders.controller';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto/order.dto';

export const ordersRouter = Router();

ordersRouter.use(authenticate);

ordersRouter.post ('/',           requireRoles(Role.CUSTOMER),              validateBody(CreateOrderDto),       asyncHandler(ctrl.create));
ordersRouter.get  ('/',                                                                                           asyncHandler(ctrl.findAll));
ordersRouter.get  ('/:id',                                                                                        asyncHandler(ctrl.findOne));
ordersRouter.patch('/:id/status', requireRoles(Role.ADMIN, Role.STAFF),     validateBody(UpdateOrderStatusDto), asyncHandler(ctrl.updateStatus));
ordersRouter.patch('/:id/cancel', requireRoles(Role.CUSTOMER),                                                    asyncHandler(ctrl.cancel));
