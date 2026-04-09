import { Router } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { authenticate } from '../../common/guards/authenticate';
import { requireRoles } from '../../common/guards/roles';
import { validateBody, validateQuery } from '../../common/utils/validate';
import { Role } from '../../enums';
import * as ctrl from './review.controller';
import { CreateReviewDto, UpdateReviewDto, FindProductReviewsDto } from './dto/review.dto';

export const reviewRouter = Router();

// Note: GET /products/:id/reviews is mounted on productRouter in product.router.ts
// This router handles /reviews/*

reviewRouter.post('/',     authenticate, requireRoles(Role.CUSTOMER), validateBody(CreateReviewDto), asyncHandler(ctrl.create));
reviewRouter.get ('/me',   authenticate, requireRoles(Role.CUSTOMER), asyncHandler(ctrl.findMyReviews));
reviewRouter.patch('/:id', authenticate, requireRoles(Role.CUSTOMER), validateBody(UpdateReviewDto), asyncHandler(ctrl.update));
reviewRouter.delete('/:id', authenticate,                              asyncHandler(ctrl.remove));
