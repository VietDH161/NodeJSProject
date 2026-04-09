import { Table, Column, Model, DataType, AllowNull, ForeignKey, CreatedAt, UpdatedAt } from 'sequelize-typescript';
import { User } from './User.model';

@Table({ tableName: 'Profile', timestamps: true })
export class Profile extends Model {
  @Column({ type: DataType.INTEGER, primaryKey: true, autoIncrement: true })
  declare id: number;

  @ForeignKey(() => User)
  @Column({ type: DataType.INTEGER, unique: true })
  declare user_id: number;

  @AllowNull(true)
  @Column(DataType.STRING)
  declare fullname: string | null;

  @AllowNull(true)
  @Column(DataType.STRING)
  declare phone: string | null;

  @AllowNull(true)
  @Column(DataType.STRING)
  declare address: string | null;

  @AllowNull(true)
  @Column(DataType.STRING)
  declare avatar: string | null;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;
}
