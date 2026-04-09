import { Category } from '../../../database/models/Category.model';
import { Product } from '../../../database/models/Product.model';
import { AppError } from '../../../common/errors/AppError';
import type { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

export class CategoryService {

  async create(dto: CreateCategoryDto) {
    const existing = await Category.findOne({ where: { name: dto.name, deletedAt: null } });
    if (existing) throw new AppError(409, 'Tên danh mục đã tồn tại');

    return Category.create({ name: dto.name, parentId: dto.parentId ?? null });
  }

  async findAllTreeInfinite() {
    const all = await Category.findAll({
      where: { deletedAt: null },
      attributes: ['id', 'name', 'parentId'],
      raw: true,
    });

    const map = new Map<number, { id: number; name: string; parentId: number | null; children: unknown[] }>();
    const tree: unknown[] = [];

    for (const cat of all as { id: number; name: string; parentId: number | null }[]) {
      map.set(cat.id, { ...cat, children: [] });
    }

    for (const cat of all as { id: number; name: string; parentId: number | null }[]) {
      const node = map.get(cat.id)!;
      if (cat.parentId === null) {
        tree.push(node);
      } else {
        const parent = map.get(cat.parentId);
        if (parent) parent.children.push(node);
      }
    }

    return tree;
  }

  async findOne(id: number) {
    const cat = await Category.findOne({
      where: { id, deletedAt: null },
      include: [{ model: Product, as: 'products', where: { deletedAt: null }, required: false }],
    });
    if (!cat) throw new AppError(404, 'Không tìm thấy danh mục');

    return {
      id: cat.id,
      name: cat.name,
      products: ((cat as any).products ?? []).map((p: Product) => ({
        id: p.id,
        name: p.name,
        price: p.current_price,
      })),
    };
  }

  async update(id: number, dto: UpdateCategoryDto) {
    const cat = await Category.findOne({ where: { id, deletedAt: null } });
    if (!cat) throw new AppError(404, 'Không tìm thấy danh mục');
    return cat.update(dto);
  }

  async remove(id: number) {
    const cat = await Category.findOne({
      where: { id, deletedAt: null },
      include: [{ model: Product, as: 'products', where: { deletedAt: null }, required: false }],
    });
    if (!cat) throw new AppError(404, 'Không tìm thấy danh mục');

    if (((cat as any).products ?? []).length > 0) {
      throw new AppError(409, 'Không thể xóa danh mục đang có sản phẩm');
    }

    const childCount = await Category.count({ where: { parentId: id, deletedAt: null } });
    if (childCount > 0) {
      throw new AppError(409, 'Không thể xóa danh mục đang có danh mục con');
    }

    await cat.destroy();
    return { message: 'Đã xóa danh mục thành công' };
  }
}

export const categoryService = new CategoryService();
