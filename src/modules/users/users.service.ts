import bcrypt from 'bcrypt';
import { Op } from 'sequelize';
import { User } from '../../database/models/User.model';
import { Profile } from '../../database/models/Profile.model';
import { AppError } from '../../common/errors/AppError';
import { Role } from '../../enums';
import { SAFE_USER_ATTRIBUTES } from '../../common/utils/safeUserSelect';
import { buildCursorWhere, normalizeTake } from '../../common/utils/pagination';
import type { UpdateUserDto } from './dto/updateProfile.dto';
import type { UpdateRoleDto } from './dto/updateRole.dto';
import type { ChangePasswordDto } from './dto/changePassword.dto';
import type { CreateUserDto } from './dto/createUser.dto';
import type { FindUsersDto } from './dto/findUsers.dto';
import { sequelize } from '../../config/database';

const PROFILE_INCLUDE = { model: Profile, as: 'profile', attributes: ['fullname', 'phone', 'address', 'avatar'] };

export class UsersService {

  async findById(userId: number) {
    const user = await User.findOne({
      where: { id: userId, deletedAt: null },
      attributes: SAFE_USER_ATTRIBUTES,
      include: [PROFILE_INCLUDE],
    });
    if (!user) throw new AppError(404, `Không tìm thấy user với ID: ${userId}`);
    return user;
  }

  async updateProfile(userId: number, dto: UpdateUserDto) {
    const user = await User.findOne({ where: { id: userId, deletedAt: null } });
    if (!user) throw new AppError(404, 'Không tìm thấy tài khoản');

    let profile = await Profile.findOne({ where: { user_id: userId } });
    if (!profile) {
      profile = await Profile.create({ user_id: userId });
    }

    await profile.update({
      ...(dto.fullName !== undefined && { fullname: dto.fullName }),
      ...(dto.phoneNumber !== undefined && { phone: dto.phoneNumber }),
      ...(dto.address !== undefined && { address: dto.address }),
    });

    return this.findById(userId);
  }

  async updateRole(id: number, dto: UpdateRoleDto) {
    const user = await User.findByPk(id);
    if (!user || user.deletedAt) throw new AppError(404, 'Không tìm thấy user');

    if (user.role === Role.ADMIN && dto.role !== Role.ADMIN) {
      const adminCount = await User.count({ where: { role: Role.ADMIN, deletedAt: null } });
      if (adminCount <= 1) {
        throw new AppError(400, 'Không thể thay đổi role của Admin duy nhất trong hệ thống');
      }
    }

    await user.update({ role: dto.role });
    return this.findById(id);
  }

  async findAll(dto: FindUsersDto) {
    const take = normalizeTake(dto.take, 50);
    const cursorWhere = buildCursorWhere(dto.lastId);

    const where: Record<string, unknown> = { ...cursorWhere };

    if (!dto.includeDeleted) where['deletedAt'] = null;
    if (dto.email) where['email'] = { [Op.iLike]: `%${dto.email}%` };
    if (dto.role) where['role'] = dto.role;
    if (dto.isVerify !== undefined) where['isVerify'] = dto.isVerify;

    return User.findAll({
      where,
      attributes: SAFE_USER_ATTRIBUTES,
      include: [PROFILE_INCLUDE],
      order: [['createdAt', 'DESC']],
      limit: take,
      paranoid: !dto.includeDeleted,
    });
  }

  async createUser(dto: CreateUserDto) {
    const existing = await User.findOne({ where: { email: dto.email } });
    if (existing) throw new AppError(409, `Email ${dto.email} đã tồn tại`);

    const hashed = await bcrypt.hash(dto.password, 10);

    const user = await sequelize.transaction(async (t) => {
      const newUser = await User.create(
        { email: dto.email, password: hashed, role: dto.role ?? Role.CUSTOMER, isVerify: true },
        { transaction: t },
      );
      if (dto.fullName || dto.phoneNumber || dto.address) {
        await Profile.create(
          { user_id: newUser.id, fullname: dto.fullName, phone: dto.phoneNumber, address: dto.address },
          { transaction: t },
        );
      }
      return newUser;
    });

    return this.findById(user.id);
  }

  async restoreUser(id: number) {
    const user = await User.findByPk(id, { paranoid: false });
    if (!user) throw new AppError(404, 'Không tìm thấy user');
    if (!user.deletedAt) throw new AppError(400, 'Tài khoản này chưa bị xóa');

    await user.restore();
    return this.findById(id);
  }

  async changePassword(userId: number, dto: ChangePasswordDto) {
    const user = await User.findOne({ where: { id: userId, deletedAt: null } });
    if (!user || !user.password) throw new AppError(404, 'Không tìm thấy tài khoản');

    const isMatch = await bcrypt.compare(dto.currentPassword, user.password);
    if (!isMatch) throw new AppError(401, 'Mật khẩu hiện tại không đúng');

    const hashed = await bcrypt.hash(dto.newPassword, 10);
    await user.update({ password: hashed, hashedRefreshToken: null });

    return { message: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.' };
  }

  async updateAvatar(userId: number, file: Express.Multer.File) {
    const avatarUrl = `/uploads/avatars/${file.filename}`;
    let profile = await Profile.findOne({ where: { user_id: userId } });
    if (!profile) {
      profile = await Profile.create({ user_id: userId, avatar: avatarUrl });
    } else {
      await profile.update({ avatar: avatarUrl });
    }
    return this.findById(userId);
  }

  async softDelete(id: number) {
    const user = await User.findByPk(id);
    if (!user || user.deletedAt) throw new AppError(404, 'Người dùng không tồn tại hoặc đã bị xóa trước đó');

    if (user.role === Role.ADMIN) {
      const adminCount = await User.count({ where: { role: Role.ADMIN, deletedAt: null } });
      if (adminCount <= 1) throw new AppError(400, 'Không thể xóa tài khoản Admin duy nhất của hệ thống');
    }

    await user.update({ hashedRefreshToken: null });
    await user.destroy();
    return { message: `Đã vô hiệu hóa tài khoản #${id}` };
  }
}

export const usersService = new UsersService();
