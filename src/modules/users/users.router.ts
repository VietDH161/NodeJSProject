import { Router } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { authenticate } from '../../common/guards/authenticate';
import { requireRoles } from '../../common/guards/roles';
import { validateBody, validateQuery } from '../../common/utils/validate';
import { avatarUpload } from '../../config/multer';
import { Role } from '../../enums';
import * as ctrl from './users.controller';
import { UpdateUserDto } from './dto/updateProfile.dto';
import { UpdateRoleDto } from './dto/updateRole.dto';
import { ChangePasswordDto } from './dto/changePassword.dto';
import { CreateUserDto } from './dto/createUser.dto';
import { FindUsersDto } from './dto/findUsers.dto';

export const usersRouter = Router();

// All users routes require auth
usersRouter.use(authenticate);

// ── Self-management ───────────────────────────────────────────────────────────
usersRouter.get   ('/me',           asyncHandler(ctrl.getMe));
usersRouter.patch ('/me',           validateBody(UpdateUserDto),    asyncHandler(ctrl.updateMe));
usersRouter.patch ('/me/avatar',    avatarUpload.single('avatar'),  asyncHandler(ctrl.updateAvatar));
usersRouter.patch ('/me/password',  validateBody(ChangePasswordDto), asyncHandler(ctrl.changePassword));
usersRouter.delete('/me',           asyncHandler(ctrl.deleteMe));

// ── Admin / Staff ─────────────────────────────────────────────────────────────
usersRouter.post  ('/',             requireRoles(Role.ADMIN),               validateBody(CreateUserDto),  asyncHandler(ctrl.createUser));
usersRouter.get   ('/',             requireRoles(Role.ADMIN),               validateQuery(FindUsersDto),  asyncHandler(ctrl.findAll));
usersRouter.get   ('/:id',          requireRoles(Role.ADMIN, Role.STAFF),                                  asyncHandler(ctrl.findOne));
usersRouter.patch ('/:id/role',     requireRoles(Role.ADMIN),               validateBody(UpdateRoleDto),  asyncHandler(ctrl.updateRole));
usersRouter.patch ('/:id/soft-delete', requireRoles(Role.ADMIN),                                           asyncHandler(ctrl.softDelete));
usersRouter.patch ('/:id/restore',  requireRoles(Role.ADMIN),                                              asyncHandler(ctrl.restoreUser));
