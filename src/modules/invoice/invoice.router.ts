import { Router } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { authenticate } from '../../common/guards/authenticate';
import { validateBody } from '../../common/utils/validate';
import * as ctrl from './invoice.controller';
import { CreateInvoiceDto } from './dto/invoice.dto';

export const invoiceRouter = Router();

invoiceRouter.use(authenticate);

invoiceRouter.post ('/',                  validateBody(CreateInvoiceDto), asyncHandler(ctrl.create));
invoiceRouter.get  ('/',                                                   asyncHandler(ctrl.findAll));
invoiceRouter.get  ('/order/:orderId',                                     asyncHandler(ctrl.findByOrder));
invoiceRouter.get  ('/:id',                                                asyncHandler(ctrl.findOne));
