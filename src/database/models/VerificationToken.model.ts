import { Table, Column, Model, DataType, ForeignKey, Index, CreatedAt } from 'sequelize-typescript';
import { User } from './User.model';
import { VerifyType } from '../../enums';

@Table({ tableName: 'VerificationToken', timestamps: true, updatedAt: false })
export class VerificationToken extends Model {
  @Column({ type: DataType.INTEGER, primaryKey: true, autoIncrement: true })
  declare id: number;

  @Index
  @ForeignKey(() => User)
  @Column(DataType.INTEGER)
  declare userId: number;

  @Column(DataType.STRING)
  declare code: string;

  @Column(DataType.ENUM(...Object.values(VerifyType)))
  declare type: VerifyType;

  @Column(DataType.DATE)
  declare expiresAt: Date;

  @CreatedAt
  declare createdAt: Date;
}
