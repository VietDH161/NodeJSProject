import { QueryTypes } from 'sequelize';
import { sequelize } from '../../config/database';
import { Cart } from '../../database/models/Cart.model';
import { CartItem } from '../../database/models/CartItem.model';
import { Product } from '../../database/models/Product.model';
import { ProductImage } from '../../database/models/ProductImage.model';
import { Order } from '../../database/models/Order.model';
import { OrderItem } from '../../database/models/OrderItem.model';
import { User } from '../../database/models/User.model';
import { AppError } from '../../common/errors/AppError';
import { OrderStatus } from '../../enums';
import { mailService } from '../mail/mail.service';
import type { AddCartItemDto, UpdateCartItemDto, CheckoutDto } from './dto/cart.dto';

const RESERVATION_TTL_MS = 30 * 60 * 1000; // 30 minutes

function stockHint(stock: number): string {
  if (stock === 0) return 'đã hết hàng';
  if (stock <= 5) return 'chỉ còn vài sản phẩm';
  if (stock <= 20) return 'còn hàng nhưng số lượng có hạn';
  return 'không đủ số lượng bạn yêu cầu';
}

async function safeDecrementStock(productId: number, quantity: number, t: any): Promise<boolean> {
  const [, affected] = await sequelize.query(
    `UPDATE "Product"
     SET stock_quantity = stock_quantity - :qty,
         "updatedAt" = NOW()
     WHERE id = :id AND stock_quantity >= :qty`,
    { replacements: { qty: quantity, id: productId }, type: QueryTypes.UPDATE, transaction: t },
  );
  return (affected as unknown as number) > 0;
}

export class CartService {


  async releaseExpiredReservations(userId: number): Promise<void> {
    const cart = await Cart.findOne({
      where: { user_id: userId },
      include: [{ model: CartItem, as: 'items' }],
    });
    if (!cart) return;

    const expiredBefore = new Date(Date.now() - RESERVATION_TTL_MS);
    const expiredItems = ((cart as any).items as CartItem[]).filter(
      (item) => item.reserved_at < expiredBefore,
    );
    if (expiredItems.length === 0) return;

    await sequelize.transaction(async (t) => {
      await Promise.all(
        expiredItems.map((item) =>
          sequelize.query(
            `UPDATE "Product" SET stock_quantity = stock_quantity + :qty, "updatedAt" = NOW() WHERE id = :id`,
            { replacements: { qty: item.quantity, id: item.product_id }, type: QueryTypes.UPDATE, transaction: t },
          ),
        ),
      );
      await CartItem.destroy({
        where: { id: expiredItems.map((i) => i.id) },
        transaction: t,
      });
    });
  }


  async getCart(userId: number) {
    await this.releaseExpiredReservations(userId);

    const cart = await Cart.findOne({
      where: { user_id: userId },
      include: [{
        model: CartItem,
        as: 'items',
        include: [{
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'current_price', 'sku', 'stock_quantity'],
          include: [{
            model: ProductImage,
            as: 'images',
            where: { is_main: true },
            required: false,
            attributes: ['url'],
            separate: false,
          }],
        }],
      }],
    });

    if (!cart || !(cart as any).items?.length) {
      return { items: [], totalAmount: 0 };
    }

    const items = ((cart as any).items as any[]).map((item) => {
      const expiresAt = new Date(item.reserved_at.getTime() + RESERVATION_TTL_MS);
      return {
        id: item.id,
        quantity: item.quantity,
        reserved_at: item.reserved_at,
        expires_at: expiresAt,
        product: {
          id: item.product.id,
          name: item.product.name,
          current_price: item.product.current_price,
          sku: item.product.sku,
          thumbnail: item.product.images?.[0]?.url ?? null,
          isAvailable: item.product.stock_quantity >= item.quantity,
        },
        subtotal: Number(item.product.current_price) * item.quantity,
      };
    });

    const totalAmount = items.reduce((sum, i) => sum + i.subtotal, 0);
    return { items, totalAmount };
  }


  async addItem(userId: number, dto: AddCartItemDto) {
    const product = await Product.findOne({ where: { id: dto.productId, deletedAt: null } });
    if (!product) throw new AppError(404, 'Sản phẩm không tồn tại');

    // Upsert cart
    let cart = await Cart.findOne({ where: { user_id: userId } });
    if (!cart) cart = await Cart.create({ user_id: userId });

    const existingItem = await CartItem.findOne({
      where: { cart_id: cart.id, product_id: dto.productId },
    });

    await sequelize.transaction(async (t) => {
      const success = await safeDecrementStock(dto.productId, dto.quantity, t);
      if (!success) {
        throw new AppError(400, `Sản phẩm "${product.name}" ${stockHint(product.stock_quantity)}`);
      }

      if (existingItem) {
        await CartItem.update(
          { quantity: existingItem.quantity + dto.quantity, reserved_at: new Date() },
          { where: { id: existingItem.id }, transaction: t },
        );
      } else {
        await CartItem.create(
          { cart_id: cart!.id, product_id: dto.productId, quantity: dto.quantity, reserved_at: new Date() },
          { transaction: t },
        );
      }
    });

    return this.getCart(userId);
  }


  async updateItem(userId: number, cartItemId: number, dto: UpdateCartItemDto) {
    const cartItem = await CartItem.findOne({
      where: { id: cartItemId },
      include: [{ model: Product, as: 'product' }],
    });

    if (!cartItem) throw new AppError(404, 'Không tìm thấy sản phẩm trong giỏ hàng');

    const cart = await Cart.findByPk(cartItem.cart_id);
    if (!cart || cart.user_id !== userId) throw new AppError(404, 'Không tìm thấy sản phẩm trong giỏ hàng');

    if (dto.quantity <= 0) {
      await sequelize.transaction(async (t) => {
        await sequelize.query(
          `UPDATE "Product" SET stock_quantity = stock_quantity + :qty, "updatedAt" = NOW() WHERE id = :id`,
          { replacements: { qty: cartItem.quantity, id: cartItem.product_id }, type: QueryTypes.UPDATE, transaction: t },
        );
        await cartItem.destroy({ transaction: t });
      });
      return this.getCart(userId);
    }

    const delta = dto.quantity - cartItem.quantity;
    if (delta === 0) return this.getCart(userId);

    await sequelize.transaction(async (t) => {
      if (delta > 0) {
        const success = await safeDecrementStock(cartItem.product_id, delta, t);
        if (!success) {
          const product = await Product.findByPk(cartItem.product_id);
          throw new AppError(400, `Sản phẩm "${(cartItem as any).product?.name}" ${stockHint(product?.stock_quantity ?? 0)}`);
        }
      } else {
        await sequelize.query(
          `UPDATE "Product" SET stock_quantity = stock_quantity + :qty, "updatedAt" = NOW() WHERE id = :id`,
          { replacements: { qty: Math.abs(delta), id: cartItem.product_id }, type: QueryTypes.UPDATE, transaction: t },
        );
      }
      await CartItem.update(
        { quantity: dto.quantity, reserved_at: new Date() },
        { where: { id: cartItemId }, transaction: t },
      );
    });

    return this.getCart(userId);
  }

  // ── Remove one item ───────────────────────────────────────────────────────

  async removeItem(userId: number, cartItemId: number) {
    const cartItem = await CartItem.findByPk(cartItemId);
    if (!cartItem) throw new AppError(404, 'Không tìm thấy sản phẩm trong giỏ hàng');

    const cart = await Cart.findByPk(cartItem.cart_id);
    if (!cart || cart.user_id !== userId) throw new AppError(404, 'Không tìm thấy sản phẩm trong giỏ hàng');

    await sequelize.transaction(async (t) => {
      await sequelize.query(
        `UPDATE "Product" SET stock_quantity = stock_quantity + :qty, "updatedAt" = NOW() WHERE id = :id`,
        { replacements: { qty: cartItem.quantity, id: cartItem.product_id }, type: QueryTypes.UPDATE, transaction: t },
      );
      await cartItem.destroy({ transaction: t });
    });

    return this.getCart(userId);
  }

  // ── Clear entire cart ─────────────────────────────────────────────────────

  async clearCart(userId: number) {
    const cart = await Cart.findOne({
      where: { user_id: userId },
      include: [{ model: CartItem, as: 'items' }],
    });
    if (!cart || !(cart as any).items?.length) return { message: 'Giỏ hàng đã trống' };

    await sequelize.transaction(async (t) => {
      await Promise.all(
        ((cart as any).items as CartItem[]).map((item) =>
          sequelize.query(
            `UPDATE "Product" SET stock_quantity = stock_quantity + :qty, "updatedAt" = NOW() WHERE id = :id`,
            { replacements: { qty: item.quantity, id: item.product_id }, type: QueryTypes.UPDATE, transaction: t },
          ),
        ),
      );
      await CartItem.destroy({ where: { cart_id: cart.id }, transaction: t });
    });

    return { message: 'Đã xóa toàn bộ giỏ hàng' };
  }

  // ── Checkout: stock already reserved, just create order ──────────────────

  async checkout(userId: number, dto: CheckoutDto) {
    await this.releaseExpiredReservations(userId);

    const cart = await Cart.findOne({
      where: { user_id: userId },
      include: [{ model: CartItem, as: 'items', include: [{ model: Product, as: 'product' }] }],
    });

    if (!cart || !(cart as any).items?.length) throw new AppError(400, 'Giỏ hàng trống, không thể đặt hàng');

    for (const item of (cart as any).items as any[]) {
      if (!item.product || item.product.deletedAt) {
        throw new AppError(400, `Sản phẩm "${item.product?.name ?? item.product_id}" không còn tồn tại`);
      }
    }

    const totalAmount = ((cart as any).items as any[]).reduce(
      (sum: number, item: any) => sum + Number(item.product.current_price) * item.quantity,
      0,
    );

    const user = await User.findByPk(userId, { attributes: ['email'] });

    const order = await sequelize.transaction(async (t) => {
      const created = await Order.create(
        {
          user_id: userId,
          total_amount: totalAmount,
          status: OrderStatus.PENDING,
          recieve_name: dto.receiverName,
          recieve_phone: dto.receiverPhone,
          recieve_address: dto.receiverAddress,
        },
        { transaction: t },
      );

      await OrderItem.bulkCreate(
        ((cart as any).items as any[]).map((item: any) => ({
          order_id: created.id,
          product_id: item.product_id,
          quantity: item.quantity,
          price_at_order: Number(item.product.current_price),
        })),
        { transaction: t },
      );

      await CartItem.destroy({ where: { cart_id: cart.id }, transaction: t });
      return created;
    });

    if (user?.email) {
      mailService.sendOrderStatusChanged(user.email, order.id, 'PENDING').catch(() => {});
    }

    return order;
  }
}

export const cartService = new CartService();
