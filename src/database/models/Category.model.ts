import { Table, Column, Model, DataType, AllowNull, ForeignKey, Index, Unique, CreatedAt, UpdatedAt, DeletedAt } from 'sequelize-typescript';

@Table({ tableName: 'Category', paranoid: true, timestamps: true })
export class Category extends Model {
  @Column({ type: DataType.INTEGER, primaryKey: true, autoIncrement: true })
  declare id: number;

  @Unique
  @Column(DataType.STRING)
  declare name: string;

  @Index
  @AllowNull(true)
  @ForeignKey(() => Category)
  @Column(DataType.INTEGER)
  declare parentId: number | null;

  @CreatedAt
  declare createdAt: Date;

  @UpdatedAt
  declare updatedAt: Date;

  @Index
  @DeletedAt
  declare deletedAt: Date | null;
}
