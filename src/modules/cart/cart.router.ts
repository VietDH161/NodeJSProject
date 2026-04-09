import { Router } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { authenticate } from '../../common/guards/authenticate';
import { validateBody } from '../../common/utils/validate';
import * as ctrl from './cart.controller';
import { AddCartItemDto, UpdateCartItemDto, CheckoutDto } from './dto/cart.dto';

export const cartRouter = Router();

cartRouter.use(authenticate);

cartRouter.get   ('/',              asyncHandler(ctrl.getCart));
cartRouter.post  ('/items',         validateBody(AddCartItemDto),    asyncHandler(ctrl.addItem));
cartRouter.patch ('/items/:id',     validateBody(UpdateCartItemDto), asyncHandler(ctrl.updateItem));
cartRouter.delete('/items/:id',     asyncHandler(ctrl.removeItem));
cartRouter.delete('/',              asyncHandler(ctrl.clearCart));
cartRouter.post  ('/checkout',      validateBody(CheckoutDto),       asyncHandler(ctrl.checkout));
