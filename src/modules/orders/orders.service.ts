import { QueryTypes } from 'sequelize';
import { sequelize } from '../../config/database';
import { Order } from '../../database/models/Order.model';
import { OrderItem } from '../../database/models/OrderItem.model';
import { Product } from '../../database/models/Product.model';
import { User } from '../../database/models/User.model';
import { Invoice } from '../../database/models/Invoice.model';
import { AppError } from '../../common/errors/AppError';
import { OrderStatus, Role } from '../../enums';
import { mailService } from '../mail/mail.service';
import { buildCursorWhere } from '../../common/utils/pagination';
import type { CreateOrderDto, UpdateOrderStatusDto } from './dto/order.dto';

const VALID_TRANSITIONS: Record<string, string[]> = {
  PENDING:   ['SHIPPED', 'PAID', 'CANCELLED'],
  SHIPPED:   ['PAID', 'CANCELLED'],
  PAID:      ['SHIPPED', 'COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

const MAX_TAKE = 20;

export class OrdersService {

  // ── Create order ─────────────────────────────────────────────────────────

  async create(userId: number, dto: CreateOrderDto) {
    const productIds = dto.items.map((i) => i.productId);
    const products = await Product.findAll({ where: { id: productIds } });

    for (const item of dto.items) {
      const product = products.find((p) => p.id === item.productId);
      if (!product || product.deletedAt) throw new AppError(404, `Không tìm thấy sản phẩm ID ${item.productId}`);
      if (product.stock_quantity === 0) throw new AppError(400, `Sản phẩm "${product.name}" đã hết hàng`);
      if (product.stock_quantity < item.quantity) throw new AppError(400, `Sản phẩm "${product.name}" không đủ số lượng (còn ${product.stock_quantity})`);
    }

    const total_amount = dto.items.reduce((sum, item) => {
      const p = products.find((pr) => pr.id === item.productId)!;
      return sum + Number(p.current_price) * item.quantity;
    }, 0);

    return sequelize.transaction(async (t) => {
      const order = await Order.create(
        {
          user_id: userId,
          total_amount,
          status: OrderStatus.PENDING,
          recieve_name: dto.receiverName,
          recieve_phone: dto.receiverPhone,
          recieve_address: dto.receiverAddress,
        },
        { transaction: t },
      );

      await OrderItem.bulkCreate(
        dto.items.map((item) => ({
          order_id: order.id,
          product_id: item.productId,
          quantity: item.quantity,
          price_at_order: Number(products.find((p) => p.id === item.productId)!.current_price),
        })),
        { transaction: t },
      );

      for (const item of dto.items) {
        const [, affected] = await sequelize.query(
          `UPDATE "Product" SET stock_quantity = stock_quantity - :qty, "updatedAt" = NOW()
           WHERE id = :id AND stock_quantity >= :qty`,
          { replacements: { qty: item.quantity, id: item.productId }, type: QueryTypes.UPDATE, transaction: t },
        );
        if ((affected as unknown as number) === 0) {
          const p = products.find((pr) => pr.id === item.productId)!;
          throw new AppError(400, `Sản phẩm "${p.name}" không đủ số lượng`);
        }
      }

      return order;
    });
  }

  // ── Find all ──────────────────────────────────────────────────────────────

  async findAll(userId: number, role: string, lastId?: number, take = 10, status?: OrderStatus) {
    const safeTake = Math.min(take, MAX_TAKE);
    const isPrivileged = role === Role.ADMIN || role === Role.STAFF;
    const where: Record<string, unknown> = {};

    if (!isPrivileged) where['user_id'] = userId;
    if (status) where['status'] = status;
    Object.assign(where, buildCursorWhere(lastId)); //cursor pagination

    return Order.findAll({
      where,
      include: [{
        model: OrderItem,
        as: 'order_items',
        include: [{ model: Product, as: 'product', attributes: ['name', 'sku'] }],
      }],
      order: [['createdAt', 'DESC']],
      limit: safeTake,
    });
  }

  // ── Find one ──────────────────────────────────────────────────────────────

  async findOne(id: number, userId: number, role: string) {
    const order = await Order.findByPk(id, {
      include: [
        {
          model: OrderItem,
          as: 'order_items',
          include: [{ model: Product, as: 'product', attributes: ['id', 'name', 'sku'] }],
        },
        { model: Invoice, as: 'invoice' },
      ],
    });

    if (!order) throw new AppError(404, `Không tìm thấy đơn hàng với ID: ${id}`);

    const isPrivileged = role === Role.ADMIN || role === Role.STAFF;
    if (!isPrivileged && order.user_id !== userId) throw new AppError(403, 'Bạn không có quyền xem đơn hàng này');

    return order;
  }

  // ── Update status (ADMIN/STAFF) ───────────────────────────────────────────

  async updateStatus(id: number, dto: UpdateOrderStatusDto) {
    const order = await Order.findByPk(id, {
      include: [
        { model: OrderItem, as: 'order_items' },
        { model: User, as: 'user', attributes: ['email'] },
      ],
    });
    if (!order) throw new AppError(404, `Không tìm thấy đơn hàng với ID: ${id}`);

    const allowed = VALID_TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(dto.status)) {
      throw new AppError(400, `Không thể chuyển trạng thái từ "${order.status}" sang "${dto.status}"`);
    }

    let updated: Order;

    if (dto.status === OrderStatus.CANCELLED) {
      updated = await sequelize.transaction(async (t) => {
        const result = await order.update({ status: dto.status }, { transaction: t });
        await Promise.all(
          ((order as any).order_items as OrderItem[]).map((item) =>
            sequelize.query(
              `UPDATE "Product" SET stock_quantity = stock_quantity + :qty, "updatedAt" = NOW() WHERE id = :id`,
              { replacements: { qty: item.quantity, id: item.product_id }, type: QueryTypes.UPDATE, transaction: t },
            ),
          ),
        );
        return result;
      });
    } else {
      updated = await order.update({ status: dto.status });
    }

    const userEmail = (order as any).user?.email;
    if (userEmail) mailService.sendOrderStatusChanged(userEmail, id, dto.status).catch(() => {});

    return updated;
  }

  // ── Cancel order (CUSTOMER) ───────────────────────────────────────────────

  async cancel(id: number, userId: number) {
    const order = await Order.findByPk(id, {
      include: [
        { model: OrderItem, as: 'order_items' },
        { model: User, as: 'user', attributes: ['email'] },
      ],
    });
    if (!order) throw new AppError(404, `Không tìm thấy đơn hàng với ID: ${id}`);
    if (order.user_id !== userId) throw new AppError(403, 'Bạn không có quyền xem đơn hàng này');
    if (order.status !== OrderStatus.PENDING) throw new AppError(400, 'Chỉ có thể hủy đơn hàng khi đang ở trạng thái PENDING');

    const result = await sequelize.transaction(async (t) => {
      const updated = await order.update({ status: OrderStatus.CANCELLED }, { transaction: t });
      await Promise.all(
        ((order as any).order_items as OrderItem[]).map((item) =>
          sequelize.query(
            `UPDATE "Product" SET stock_quantity = stock_quantity + :qty, "updatedAt" = NOW() WHERE id = :id`,
            { replacements: { qty: item.quantity, id: item.product_id }, type: QueryTypes.UPDATE, transaction: t },
          ),
        ),
      );
      return updated;
    });

    const userEmail = (order as any).user?.email;
    if (userEmail) mailService.sendOrderStatusChanged(userEmail, id, 'CANCELLED').catch(() => {});

    return result;
  }
}

export const ordersService = new OrdersService();
