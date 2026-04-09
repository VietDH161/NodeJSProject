import { Table, Column, Model, DataType, ForeignKey, AllowNull, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { Order } from './Order.model';
import { User } from './User.model';

@Table({ tableName: 'Invoice', timestamps: true })
export class Invoice extends Model {
  @Column({ type: DataType.INTEGER, primaryKey: true, autoIncrement: true })
  declare id: number;

  @ForeignKey(() => Order)
  @Column({ type: DataType.INTEGER, unique: true })
  declare order_id: number;

  @ForeignKey(() => User)
  @Column(DataType.INTEGER)
  declare user_id: number;

  @Column(DataType.STRING)
  declare invoice_number: string;

  @Column(DataType.DATE)
  declare invoice_date: Date;

  @Column(DataType.FLOAT)
  declare invoice_amount: number;

  @Column(DataType.STRING)
  declare billing_address: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  declare tax_code: string | null;

  @AllowNull(true)
  @Column(DataType.STRING)
  declare company_name: string | null;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;
}
