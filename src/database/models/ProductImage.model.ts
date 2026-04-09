import { Table, Column, Model, DataType, ForeignKey, Default, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { Product } from './Product.model';

@Table({ tableName: 'ProductImage', timestamps: true })
export class ProductImage extends Model {
  @Column({ type: DataType.INTEGER, primaryKey: true, autoIncrement: true })
  declare id: number;

  @ForeignKey(() => Product)
  @Column(DataType.INTEGER)
  declare product_id: number;

  @Column(DataType.STRING)
  declare url: string;

  @Default(false)
  @Column(DataType.BOOLEAN)
  declare is_main: boolean;

  @Default(0)
  @Column(DataType.INTEGER)
  declare sort_order: number;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;
}
