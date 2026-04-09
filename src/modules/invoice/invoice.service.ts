import { randomInt } from 'crypto';
import { Invoice } from '../../database/models/Invoice.model';
import { Order } from '../../database/models/Order.model';
import { OrderItem } from '../../database/models/OrderItem.model';
import { Product } from '../../database/models/Product.model';
import { User } from '../../database/models/User.model';
import { Profile } from '../../database/models/Profile.model';
import { AppError } from '../../common/errors/AppError';
import { OrderStatus, Role } from '../../enums';
import { buildCursorWhere } from '../../common/utils/pagination';
import type { CreateInvoiceDto } from './dto/invoice.dto';

const ELIGIBLE_STATUSES: string[] = [OrderStatus.PAID, OrderStatus.COMPLETED];
const MAX_TAKE = 20;

export class InvoiceService {

  async create(userId: number, role: string, dto: CreateInvoiceDto) {
    const order = await Order.findByPk(dto.orderId, {
      include: [{ model: Invoice, as: 'invoice' }],
    });
    if (!order) throw new AppError(404, `Không tìm thấy đơn hàng với ID: ${dto.orderId}`);

    const isPrivileged = role === Role.ADMIN || role === Role.STAFF;
    if (!isPrivileged && order.user_id !== userId) throw new AppError(403, 'Bạn không có quyền xem hóa đơn này');
    if (!ELIGIBLE_STATUSES.includes(order.status)) throw new AppError(400, 'Chỉ có thể tạo hóa đơn cho đơn hàng đã thanh toán hoặc hoàn thành');
    if ((order as any).invoice) throw new AppError(409, 'Đơn hàng này đã có hóa đơn');

    const invoiceNumber = this.generateInvoiceNumber();
    const invoice = await Invoice.create({
      order_id: dto.orderId,
      user_id: order.user_id,
      invoice_number: invoiceNumber,
      invoice_date: new Date(),
      invoice_amount: Number(order.total_amount),
      billing_address: dto.billingAddress,
      tax_code: dto.taxCode ?? null,
      company_name: dto.companyName ?? null,
    });

    return Invoice.findByPk(invoice.id, {
      include: [{ model: Order, attributes: ['id', 'status', 'total_amount', 'recieve_name'] }],
    });
  }

  async findAll(userId: number, role: string, lastId?: number, take = 10) {
    const safeTake = Math.min(take, MAX_TAKE);
    const isPrivileged = role === Role.ADMIN || role === Role.STAFF;
    const where: Record<string, unknown> = isPrivileged ? {} : { user_id: userId };
    Object.assign(where, buildCursorWhere(lastId));   //Cursor pagination

    return Invoice.findAll({
      where,
      include: [
        { model: Order, attributes: ['id', 'status', 'total_amount'] },
        { model: User, attributes: ['email'], include: [{ model: Profile, as: 'profile', attributes: ['fullname'] }] },
      ],
      order: [['invoice_date', 'DESC']],
      limit: safeTake,
    });
  }

  async findOne(id: number, userId: number, role: string) {
    const invoice = await Invoice.findByPk(id, {
      include: [
        {
          model: Order,
          include: [{ model: OrderItem, as: 'order_items', include: [{ model: Product, as: 'product', attributes: ['name', 'sku'] }] }],
        },
        { model: User, attributes: ['email'], include: [{ model: Profile, as: 'profile', attributes: ['fullname', 'phone'] }] },
      ],
    });
    if (!invoice) throw new AppError(404, 'Không tìm thấy hóa đơn');

    const isPrivileged = role === Role.ADMIN || role === Role.STAFF;
    if (!isPrivileged && invoice.user_id !== userId) throw new AppError(403, 'Bạn không có quyền xem hóa đơn này');

    return invoice;
  }

  async findByOrder(orderId: number, userId: number, role: string) {
    const invoice = await Invoice.findOne({
      where: { order_id: orderId },
      include: [
        {
          model: Order,
          include: [{ model: OrderItem, as: 'order_items', include: [{ model: Product, as: 'product', attributes: ['name', 'sku'] }] }],
        },
        { model: User, attributes: ['email'], include: [{ model: Profile, as: 'profile', attributes: ['fullname'] }] },
      ],
    });
    if (!invoice) throw new AppError(404, 'Không tìm thấy hóa đơn');

    const isPrivileged = role === Role.ADMIN || role === Role.STAFF;
    if (!isPrivileged && invoice.user_id !== userId) throw new AppError(403, 'Bạn không có quyền xem hóa đơn này');

    return invoice;
  }

  private generateInvoiceNumber(): string {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `INV-${date}-${randomInt(100000, 1000000)}`;
  }
}

export const invoiceService = new InvoiceService();
