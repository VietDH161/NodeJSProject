import { Router } from 'express';
import { asyncHandler } from '../../../common/utils/asyncHandler';
import { authenticate } from '../../../common/guards/authenticate';
import { requireRoles } from '../../../common/guards/roles';
import { validateBody } from '../../../common/utils/validate';
import { Role } from '../../../enums';
import * as ctrl from './category.controller';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

export const categoryRouter = Router();

categoryRouter.post ('/',    authenticate, requireRoles(Role.ADMIN, Role.STAFF), validateBody(CreateCategoryDto),  asyncHandler(ctrl.create));
categoryRouter.get  ('/',                                                                                            asyncHandler(ctrl.findAll));
categoryRouter.get  ('/:id',                                                                                        asyncHandler(ctrl.findOne));
categoryRouter.put  ('/:id', authenticate, requireRoles(Role.ADMIN, Role.STAFF), validateBody(UpdateCategoryDto),  asyncHandler(ctrl.update));
categoryRouter.delete('/:id', authenticate, requireRoles(Role.ADMIN),                                              asyncHandler(ctrl.remove));
