import { Table, Column, Model, DataType, ForeignKey, AllowNull, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { User } from './User.model';
import { Product } from './Product.model';
import { Order } from './Order.model';

@Table({
  tableName: 'Review',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['user_id', 'product_id', 'order_id'] },
  ],
})
export class Review extends Model {
  @Column({ type: DataType.INTEGER, primaryKey: true, autoIncrement: true })
  declare id: number;

  @ForeignKey(() => User)
  @Column(DataType.INTEGER)
  declare user_id: number;

  @ForeignKey(() => Product)
  @Column(DataType.INTEGER)
  declare product_id: number;

  @ForeignKey(() => Order)
  @Column(DataType.INTEGER)
  declare order_id: number;

  @Column(DataType.INTEGER)
  declare rating: number;

  @AllowNull(true)
  @Column(DataType.STRING(500))
  declare comment: string | null;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;
}
