import { Table, Column, Model, DataType, ForeignKey, AllowNull, Unique, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { Order } from './Order.model';
import { User } from './User.model';
import { PaymentMethod, PaymentStatus } from '../../enums';

@Table({ tableName: 'Payment', timestamps: true })
export class Payment extends Model {
  @Column({ type: DataType.INTEGER, primaryKey: true, autoIncrement: true })
  declare id: number;

  @ForeignKey(() => Order)
  @Column({ type: DataType.INTEGER, unique: true })
  declare order_id: number;

  @ForeignKey(() => User)
  @Column(DataType.INTEGER)
  declare user_id: number;

  @Column(DataType.ENUM(...Object.values(PaymentMethod)))
  declare method: PaymentMethod;

  @Column(DataType.ENUM(...Object.values(PaymentStatus)))
  declare status: PaymentStatus;

  @Column(DataType.DECIMAL(12, 2))
  declare payment_amount: number;

  @Unique
  @Column(DataType.STRING)
  declare payment_number: string;

  @AllowNull(true)
  @Column(DataType.DATE)
  declare payment_date: Date | null;

  @AllowNull(true)
  @Column(DataType.STRING)
  declare content: string | null;

  @AllowNull(true)
  @Column(DataType.STRING)
  declare vnpay_txn_ref: string | null;

  @AllowNull(true)
  @Column(DataType.STRING)
  declare vnpay_transaction_id: string | null;

  @AllowNull(true)
  @Column(DataType.STRING)
  declare vnpay_bank_code: string | null;

  @AllowNull(true)
  @Column(DataType.STRING)
  declare vnpay_response_code: string | null;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;
}
