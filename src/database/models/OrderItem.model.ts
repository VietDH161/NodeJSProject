import { Table, Column, Model, DataType, ForeignKey, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { Order } from './Order.model';
import { Product } from './Product.model';

@Table({ tableName: 'OrderItem', timestamps: true })
export class OrderItem extends Model {
  @Column({ type: DataType.INTEGER, primaryKey: true, autoIncrement: true })
  declare id: number;

  @ForeignKey(() => Order)
  @Column(DataType.INTEGER)
  declare order_id: number;

  @ForeignKey(() => Product)
  @Column(DataType.INTEGER)
  declare product_id: number;

  @Column(DataType.INTEGER)
  declare quantity: number;

  @Column(DataType.DECIMAL(12, 2))
  declare price_at_order: number;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;
}
