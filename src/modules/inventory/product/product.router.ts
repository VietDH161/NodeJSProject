import { Router } from 'express';
import { asyncHandler } from '../../../common/utils/asyncHandler';
import { authenticate } from '../../../common/guards/authenticate';
import { requireRoles } from '../../../common/guards/roles';
import { validateBody, validateQuery } from '../../../common/utils/validate';
import { productImageUpload } from '../../../config/multer';
import { Role } from '../../../enums';
import * as ctrl from './product.controller';
import * as reviewCtrl from '../../review/review.controller';
import { CreateProductDto, UpdateProductDto, FindProductsDto } from './dto/product.dto';

export const productRouter = Router();

// ── Product CRUD ──────────────────────────────────────────────────────────────
productRouter.post('/',
  authenticate, requireRoles(Role.ADMIN),
  productImageUpload.array('images', 10),
  validateBody(CreateProductDto),
  asyncHandler(ctrl.create),
);

productRouter.get('/',    validateQuery(FindProductsDto), asyncHandler(ctrl.findAll));
productRouter.get('/:id',                                  asyncHandler(ctrl.findOne));

productRouter.put('/:id',
  authenticate, requireRoles(Role.ADMIN, Role.STAFF),
  productImageUpload.array('images', 10),
  validateBody(UpdateProductDto),
  asyncHandler(ctrl.update),
);

productRouter.delete('/:id', authenticate, requireRoles(Role.ADMIN), asyncHandler(ctrl.remove));

// ── Product Images ────────────────────────────────────────────────────────────
productRouter.post('/:id/images',
  authenticate, requireRoles(Role.ADMIN, Role.STAFF),
  productImageUpload.array('images', 10),
  asyncHandler(ctrl.uploadImages),
);

productRouter.get ('/:id/images',  asyncHandler(ctrl.getImages));
productRouter.get ('/:id/reviews', asyncHandler(reviewCtrl.findByProduct));

productRouter.patch('/:id/images/:imageId/main',
  authenticate, requireRoles(Role.ADMIN, Role.STAFF),
  asyncHandler(ctrl.setMainImage),
);

productRouter.delete('/:id/images/:imageId',
  authenticate, requireRoles(Role.ADMIN, Role.STAFF),
  asyncHandler(ctrl.deleteImage),
);
