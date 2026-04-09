import { createHmac, randomInt } from 'crypto';
import { Payment } from '../../database/models/Payment.model';
import { Order } from '../../database/models/Order.model';
import { OrderItem } from '../../database/models/OrderItem.model';
import { Product } from '../../database/models/Product.model';
import { AppError } from '../../common/errors/AppError';
import { OrderStatus, PaymentMethod, PaymentStatus, Role } from '../../enums';
import { env } from '../../config/env';
import { sequelize } from '../../config/database';
import { buildCursorWhere } from '../../common/utils/pagination';
import type { CreatePaymentDto } from './dto/payment.dto';

const MAX_TAKE = 20;

export class PaymentService {

  // ── Create payment ────────────────────────────────────────────────────────

  async createPayment(userId: number, dto: CreatePaymentDto, ipAddr: string) {
    const order = await Order.findByPk(dto.orderId, {
      include: [{ model: Payment, as: 'payment' }],
    });

    if (!order) throw new AppError(404, 'Không tìm thấy đơn hàng để thanh toán');
    if (order.user_id !== userId) throw new AppError(403, 'Bạn không có quyền xem thanh toán này');
    if (order.status !== OrderStatus.PENDING) throw new AppError(400, 'Đơn hàng không ở trạng thái chờ thanh toán');
    if ((order as any).payment) throw new AppError(409, 'Đơn hàng này đã có thanh toán');

    const paymentNumber = this.generatePaymentNumber();

    if (dto.method === PaymentMethod.COD) {
      const payment = await Payment.create({
        order_id: dto.orderId,
        user_id: userId,
        method: PaymentMethod.COD,
        status: PaymentStatus.PENDING,
        payment_amount: order.total_amount,
        payment_number: paymentNumber,
        content: `COD - Đơn hàng #${dto.orderId}`,
      });
      return { type: 'COD', payment };
    }

    // VNPay
    const payment = await Payment.create({
      order_id: dto.orderId,
      user_id: userId,
      method: PaymentMethod.VNPAY,
      status: PaymentStatus.PENDING,
      payment_amount: order.total_amount,
      payment_number: paymentNumber,
      content: `Thanh toán đơn hàng #${dto.orderId}`,
      vnpay_txn_ref: paymentNumber,
    });

    const redirectUrl = this.buildVnpayUrl(
      paymentNumber,
      Number(order.total_amount),
      `Thanh toan don hang ${dto.orderId}`,
      ipAddr,
    );

    return { type: 'VNPAY', payment, redirectUrl };
  }

  // ── VNPay IPN (server-to-server, no JWT) ─────────────────────────────────

  async handleVnpayIpn(query: Record<string, string>) {
    if (!this.verifySignature(query)) return { RspCode: '97', Message: 'Invalid Checksum' };

    const payment = await Payment.findOne({ where: { vnpay_txn_ref: query['vnp_TxnRef'] } });
    if (!payment) return { RspCode: '01', Message: 'Order not found' };

    if (payment.status !== PaymentStatus.PENDING) return { RspCode: '02', Message: 'Order already confirmed' };

    const vnpAmount = Number(query['vnp_Amount']) / 100;
    if (Math.round(vnpAmount) !== Math.round(Number(payment.payment_amount))) {
      return { RspCode: '04', Message: 'Invalid amount' };
    }

    if (query['vnp_ResponseCode'] === '00') {
      await sequelize.transaction(async (t) => {
        await payment.update(
          {
            status: PaymentStatus.SUCCESS,
            vnpay_transaction_id: query['vnp_TransactionNo'],
            vnpay_bank_code: query['vnp_BankCode'],
            vnpay_response_code: query['vnp_ResponseCode'],
          },
          { transaction: t },
        );
        await Order.update({ status: OrderStatus.PAID }, { where: { id: payment.order_id }, transaction: t });
      });
    } else {
      await payment.update({ status: PaymentStatus.FAILED, vnpay_response_code: query['vnp_ResponseCode'] });
    }

    return { RspCode: '00', Message: 'Confirm Success' };
  }

  // ── VNPay Return  ────────────────────────────────────────────────────────────────────

  async handleVnpayReturn(query: Record<string, string>) {
    if (!this.verifySignature(query)) throw new AppError(400, 'Chữ ký không hợp lệ');

    const payment = await Payment.findOne({
      where: { vnpay_txn_ref: query['vnp_TxnRef'] },
      include: [{ model: Order, attributes: ['id', 'status', 'total_amount'] }],
    });
    if (!payment) throw new AppError(404, 'Không tìm thấy thanh toán');

    return {
      isSuccess: query['vnp_ResponseCode'] === '00',
      responseCode: query['vnp_ResponseCode'],
      bankCode: query['vnp_BankCode'],
      amount: Number(query['vnp_Amount']) / 100,
      payment,
    };
  }

  // ── Find all ──────────────────────────────────────────────────────────────

  async findAll(userId: number, role: string, lastId?: number, take = 10) {
    const safeTake = Math.min(take, MAX_TAKE);
    const isPrivileged = role === Role.ADMIN || role === Role.STAFF;
    const where: Record<string, unknown> = isPrivileged ? {} : { user_id: userId };
    Object.assign(where, buildCursorWhere(lastId)); //Cursor pagination

    return Payment.findAll({
      where,
      include: [{ model: Order, attributes: ['id', 'status', 'total_amount'] }],
      order: [['createdAt', 'DESC']],
      limit: safeTake,
    });
  }

  // ── Find one ──────────────────────────────────────────────────────────────

  async findOne(id: number, userId: number, role: string) {
    const payment = await Payment.findByPk(id, {
      include: [{
        model: Order,
        include: [{
          model: OrderItem,
          as: 'order_items',
          include: [{ model: Product, as: 'product', attributes: ['name', 'sku'] }],
        }],
      }],
    });
    if (!payment) throw new AppError(404, 'Không tìm thấy thanh toán');

    const isPrivileged = role === Role.ADMIN || role === Role.STAFF;
    if (!isPrivileged && payment.user_id !== userId) throw new AppError(403, 'Bạn không có quyền xem thanh toán này');

    return payment;
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private generatePaymentNumber(): string {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `PAY-${date}-${randomInt(100000, 1000000)}`;
  }

  private buildVnpayUrl(txnRef: string, amount: number, orderInfo: string, ipAddr: string): string {
    const now = new Date();
    const createDate = this.formatVnpDate(now);
    const expireDate = this.formatVnpDate(new Date(now.getTime() + 15 * 60 * 1000));

    const params: Record<string, string> = {
      vnp_Version:    '2.1.0',
      vnp_Command:    'pay',
      vnp_TmnCode:    env.VNPAY_TMN_CODE,
      vnp_Locale:     'vn',
      vnp_CurrCode:   'VND',
      vnp_TxnRef:     txnRef,
      vnp_OrderInfo:  orderInfo,
      vnp_OrderType:  'other',
      vnp_Amount:     String(Math.round(amount * 100)),
      vnp_ReturnUrl:  env.VNPAY_RETURN_URL,
      vnp_IpAddr:     ipAddr || '127.0.0.1',
      vnp_CreateDate: createDate,
      vnp_ExpireDate: expireDate,
    };

    const signData = Object.keys(params)
      .sort()
      .map((k) => `${k}=${encodeURIComponent(params[k]).replace(/%20/g, '+')}`)
      .join('&');

    const hmac = createHmac('sha512', env.VNPAY_HASH_SECRET).update(signData).digest('hex');
    params['vnp_SecureHash'] = hmac;

    const qs = Object.keys(params)
      .sort()
      .map((k) => `${k}=${encodeURIComponent(params[k]).replace(/%20/g, '+')}`)
      .join('&');

    return `${env.VNPAY_PAYMENT_URL}?${qs}`;
  }

  private verifySignature(query: Record<string, string>): boolean {
    const secureHash = query['vnp_SecureHash'];
    if (!secureHash) return false;

    const params = { ...query };
    delete params['vnp_SecureHash'];
    delete params['vnp_SecureHashType'];

    const signData = Object.keys(params)
      .sort()
      .filter((k) => params[k] !== '' && params[k] !== undefined)
      .map((k) => `${k}=${encodeURIComponent(params[k]).replace(/%20/g, '+')}`)
      .join('&');

    const hmac = createHmac('sha512', env.VNPAY_HASH_SECRET).update(signData).digest('hex');
    return hmac === secureHash;
  }

  private formatVnpDate(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    const vnDate = new Date(date.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
    return `${vnDate.getFullYear()}${pad(vnDate.getMonth() + 1)}${pad(vnDate.getDate())}${pad(vnDate.getHours())}${pad(vnDate.getMinutes())}${pad(vnDate.getSeconds())}`;
  }
}

export const paymentService = new PaymentService();
