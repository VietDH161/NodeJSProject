import nodemailer from 'nodemailer';
import { env } from '../../config/env';

export class MailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: env.MAIL_HOST,
      port: env.MAIL_PORT,
      secure: false,
      auth: {
        user: env.MAIL_USER,
        pass: env.MAIL_PASS,
      },
    });
  }

  async sendOtp(email: string, code: string): Promise<void> {
    await this.transporter.sendMail({
      from: `"LiMiDu Badminton" <${env.MAIL_USER}>`,
      to: email,
      subject: 'Xác thực tài khoản LiMiDu',
      html: `
        <h2>Xác thực tài khoản</h2>
        <p>Mã OTP của bạn là:</p>
        <h1 style="letter-spacing: 8px; color: #2563eb;">${code}</h1>
        <p>Mã có hiệu lực trong <strong>5 phút</strong>. Vui lòng không chia sẻ mã này cho ai.</p>
      `,
    });
  }

  async sendResetPassword(email: string, code: string): Promise<void> {
    await this.transporter.sendMail({
      from: `"LiMiDu Badminton" <${env.MAIL_USER}>`,
      to: email,
      subject: 'Đặt lại mật khẩu LiMiDu',
      html: `
        <h2>Đặt lại mật khẩu</h2>
        <p>Mã xác nhận đặt lại mật khẩu của bạn là:</p>
        <h1 style="letter-spacing: 8px; color: #dc2626;">${code}</h1>
        <p>Mã có hiệu lực trong <strong>10 phút</strong>. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.</p>
      `,
    });
  }

  private readonly statusLabels: Record<string, { label: string; color: string }> = {
    PENDING:   { label: 'Đang chờ xử lý', color: '#f59e0b' },
    PAID:      { label: 'Đã thanh toán',   color: '#2563eb' },
    SHIPPED:   { label: 'Đang giao hàng',  color: '#8b5cf6' },
    COMPLETED: { label: 'Hoàn thành',       color: '#16a34a' },
    CANCELLED: { label: 'Đã huỷ',           color: '#dc2626' },
  };

  async sendOrderStatusChanged(email: string, orderId: number, status: string): Promise<void> {
    const { label, color } = this.statusLabels[status] ?? { label: status, color: '#6b7280' };
    await this.transporter.sendMail({
      from: `"LiMiDu Badminton" <${env.MAIL_USER}>`,
      to: email,
      subject: `Đơn hàng #${orderId} - ${label}`,
      html: `
        <h2>Cập nhật đơn hàng #${orderId}</h2>
        <p>Trạng thái đơn hàng của bạn đã được cập nhật:</p>
        <h1 style="color: ${color};">${label}</h1>
        <p>Thời gian: ${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</p>
        <p>Cảm ơn bạn đã mua sắm tại LiMiDu Badminton Store!</p>
      `,
    });
  }
}

export const mailService = new MailService();
