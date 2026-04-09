import { Table, Column, Model, DataType, ForeignKey, CreatedAt, UpdatedAt, Index } from 'sequelize-typescript';
import { Cart } from './Cart.model';
import { Product } from './Product.model';

@Table({
  tableName: 'CartItem',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['cart_id', 'product_id'] },
  ],
})
export class CartItem extends Model {
  @Column({ type: DataType.INTEGER, primaryKey: true, autoIncrement: true })
  declare id: number;

  @Index
  @ForeignKey(() => Cart)
  @Column(DataType.INTEGER)
  declare cart_id: number;

  @ForeignKey(() => Product)
  @Column(DataType.INTEGER)
  declare product_id: number;

  @Column(DataType.INTEGER)
  declare quantity: number;

  @Column(DataType.DATE)
  declare reserved_at: Date;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;
}
