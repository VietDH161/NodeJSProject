import { Review } from '../../database/models/Review.model';
import { Order } from '../../database/models/Order.model';
import { OrderItem } from '../../database/models/OrderItem.model';
import { Product } from '../../database/models/Product.model';
import { User } from '../../database/models/User.model';
import { Profile } from '../../database/models/Profile.model';
import { AppError } from '../../common/errors/AppError';
import { OrderStatus, Role } from '../../enums';
import { buildCursorWhere } from '../../common/utils/pagination';
import type { CreateReviewDto, UpdateReviewDto } from './dto/review.dto';
import { UniqueConstraintError } from 'sequelize';

const MAX_TAKE = 20;

export class ReviewService {

  async create(userId: number, dto: CreateReviewDto) {
    const order = await Order.findByPk(dto.orderId, {
      include: [{ model: OrderItem, as: 'order_items' }],
    });
    if (!order) throw new AppError(404, 'Không tìm thấy đơn hàng');
    if (order.user_id !== userId) throw new AppError(403, 'Đơn hàng không thuộc về bạn');
    if (order.status !== OrderStatus.COMPLETED) throw new AppError(400, 'Chỉ có thể đánh giá khi đơn hàng đã hoàn thành');

    const hasProduct = ((order as any).order_items as OrderItem[]).some((item) => item.product_id === dto.productId);
    if (!hasProduct) throw new AppError(400, 'Sản phẩm này không có trong đơn hàng');

    try {
      const review = await Review.create({
        user_id: userId,
        product_id: dto.productId,
        order_id: dto.orderId,
        rating: dto.rating,
        comment: dto.comment ?? null,
      });

      return Review.findByPk(review.id, {
        include: [{ model: User, as: 'user', attributes: [], include: [{ model: Profile, as: 'profile', attributes: ['fullname'] }] }],
      });
    } catch (err) {
      if (err instanceof UniqueConstraintError) {
        throw new AppError(409, 'Bạn đã đánh giá sản phẩm này trong đơn hàng này rồi');
      }
      throw err;
    }
  }

  async findByProduct(productId: number, lastId?: number, take = 10) {
    const safeTake = Math.min(take, MAX_TAKE);
    const where: Record<string, unknown> = { product_id: productId };
    Object.assign(where, buildCursorWhere(lastId)); //Cursor pagination

    const [reviews, allRatings] = await Promise.all([
      Review.findAll({
        where,
        include: [{
          model: User,
          as: 'user',
          attributes: [],
          include: [{ model: Profile, as: 'profile', attributes: ['fullname'] }],
        }],
        order: [['createdAt', 'DESC']],
        limit: safeTake,
      }),
      Review.findAll({ where: { product_id: productId }, attributes: ['rating'], raw: true }),
    ]);

    const avgRating =
      allRatings.length > 0
        ? parseFloat((allRatings.reduce((s, r) => s + (r as any).rating, 0) / allRatings.length).toFixed(1))
        : 0;

    return {
      averageRating: avgRating,
      totalReviews: allRatings.length,
      reviews: reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        user: { fullname: (r as any).user?.profile?.fullname ?? 'Ẩn danh' },
        createdAt: r.createdAt,
      })),
    };
  }

  async findMyReviews(userId: number, lastId?: number, take = 10) {
    const safeTake = Math.min(take, MAX_TAKE);
    const where: Record<string, unknown> = { user_id: userId };
    Object.assign(where, buildCursorWhere(lastId)); //Cursor pagination

    return Review.findAll({
      where,
      include: [{ model: Product, as: 'product', attributes: ['id', 'name', 'sku'] }],
      order: [['createdAt', 'DESC']],
      limit: safeTake,
    });
  }

  async update(userId: number, reviewId: number, dto: UpdateReviewDto) {
    const review = await Review.findByPk(reviewId);
    if (!review) throw new AppError(404, 'Không tìm thấy đánh giá');
    if (review.user_id !== userId) throw new AppError(403, 'Bạn chỉ có thể sửa đánh giá của mình');

    await review.update({
      ...(dto.rating !== undefined && { rating: dto.rating }),
      ...(dto.comment !== undefined && { comment: dto.comment }),
    });
    return review;
  }

  async remove(userId: number, role: string, reviewId: number) {
    const review = await Review.findByPk(reviewId);
    if (!review) throw new AppError(404, 'Không tìm thấy đánh giá');

    if (role !== Role.ADMIN && review.user_id !== userId) {
      throw new AppError(403, 'Bạn chỉ có thể xóa đánh giá của mình');
    }

    await review.destroy();
    return { message: 'Đã xóa đánh giá' };
  }
}

export const reviewService = new ReviewService();
