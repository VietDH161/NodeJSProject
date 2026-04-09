import { Table, Column, Model, DataType, AllowNull, ForeignKey, Index, Unique, Default, CreatedAt, UpdatedAt, DeletedAt } from 'sequelize-typescript';
import { Category } from './Category.model';

@Table({ tableName: 'Product', paranoid: true, timestamps: true })
export class Product extends Model {
  @Column({ type: DataType.INTEGER, primaryKey: true, autoIncrement: true })
  declare id: number;

  @Index
  @Unique
  @Column(DataType.STRING)
  declare name: string;

  @AllowNull(true)
  @Column(DataType.TEXT)
  declare description: string | null;

  @Column(DataType.DECIMAL(12, 2))
  declare current_price: number;

  @Default(0)
  @Column(DataType.INTEGER)
  declare stock_quantity: number;

  @Unique
  @Column(DataType.STRING)
  declare sku: string;

  @Index
  @AllowNull(true)
  @ForeignKey(() => Category)
  @Column(DataType.INTEGER)
  declare category_id: number | null;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;

  @Index
  @DeletedAt
  declare deletedAt: Date | null;
}
