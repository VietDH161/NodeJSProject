import { Table, Column, Model, DataType, ForeignKey, Index, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { User } from './User.model';
import { OrderStatus } from '../../enums';

@Table({ tableName: 'Order', timestamps: true })
export class Order extends Model {
  @Column({ type: DataType.INTEGER, primaryKey: true, autoIncrement: true })
  declare id: number;

  @Index
  @ForeignKey(() => User)
  @Column(DataType.INTEGER)
  declare user_id: number;

  @Column(DataType.DECIMAL(12, 2))
  declare total_amount: number;

  @Index
  @Column(DataType.ENUM(...Object.values(OrderStatus)))
  declare status: OrderStatus;

  @Column(DataType.STRING)
  declare recieve_name: string;

  @Column(DataType.STRING)
  declare recieve_phone: string;

  @Column(DataType.STRING)
  declare recieve_address: string;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;
}
