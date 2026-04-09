import { Op } from 'sequelize';
import { Product } from '../../../database/models/Product.model';
import { Category } from '../../../database/models/Category.model';
import { ProductImage } from '../../../database/models/ProductImage.model';
import { Review } from '../../../database/models/Review.model';
import { AppError } from '../../../common/errors/AppError';
import { buildCursorWhere, normalizeTake } from '../../../common/utils/pagination';
import type { CreateProductDto, UpdateProductDto, FindProductsDto } from './dto/product.dto';

export class ProductService {

  async create(dto: CreateProductDto) {
    const existing = await Product.findOne({ where: { name: dto.name, deletedAt: null } });
    if (existing) throw new AppError(409, 'Tên sản phẩm đã tồn tại');

    if (dto.categoryId) {
      const cat = await Category.findOne({ where: { id: dto.categoryId, deletedAt: null } });
      if (!cat) throw new AppError(404, `Không tìm thấy danh mục ID ${dto.categoryId}`);
    }

    return Product.create({
      name: dto.name,
      description: dto.description ?? null,
      current_price: dto.current_price,
      stock_quantity: dto.stock_quantity,
      sku: dto.sku,
      category_id: dto.categoryId ?? null,
    });
  }

  async findAll(dto: FindProductsDto) {
    const take = normalizeTake(dto.take, 50);
    const where: Record<string, unknown> = {
      deletedAt: null,
      ...buildCursorWhere(dto.lastId),
    };

    if (dto.name) where['name'] = { [Op.iLike]: `%${dto.name}%` };
    if (dto.categoryId !== undefined) where['category_id'] = dto.categoryId;
    if (dto.minPrice !== undefined || dto.maxPrice !== undefined) {
      where['current_price'] = {
        ...(dto.minPrice !== undefined && { [Op.gte]: dto.minPrice }),
        ...(dto.maxPrice !== undefined && { [Op.lte]: dto.maxPrice }),
      };
    }

    return Product.findAll({
      where,
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        {
          model: ProductImage,
          as: 'images',
          attributes: ['id', 'url', 'is_main'],
          separate: true,
          order: [['sort_order', 'ASC']],
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: take,
    });
  }

  async findOne(id: number) {
    const product = await Product.findOne({
      where: { id, deletedAt: null },
      include: [{ model: Category, as: 'category', attributes: ['name'] }],
    });
    if (!product) throw new AppError(404, 'Không tìm thấy sản phẩm');

    const [images, reviewStats] = await Promise.all([
      ProductImage.findAll({
        where: { product_id: id },
        attributes: ['id', 'url', 'is_main', 'sort_order'],
        order: [['sort_order', 'ASC']],
      }),
      Review.findAll({ where: { product_id: id }, attributes: ['rating'], raw: true }),
    ]);

    const avgRating =
      reviewStats.length > 0
        ? parseFloat((reviewStats.reduce((s, r) => s + (r as any).rating, 0) / reviewStats.length).toFixed(1))
        : 0;

    return {
      id: product.id,
      name: product.name,
      price: product.current_price,
      description: product.description,
      stock_quantity: product.stock_quantity,
      sku: product.sku,
      categoryId: product.category_id,
      categoryName: (product as any).category?.name,
      images,
      mainImage: images.find((img) => img.is_main) ?? null,
      averageRating: avgRating,
      reviewCount: reviewStats.length,
    };
  }

  async update(id: number, dto: UpdateProductDto) {
    const product = await Product.findOne({ where: { id, deletedAt: null } });
    if (!product) throw new AppError(404, 'Không tìm thấy sản phẩm');

    if (dto.categoryId) {
      const cat = await Category.findOne({ where: { id: dto.categoryId, deletedAt: null } });
      if (!cat) throw new AppError(404, `Không tìm thấy danh mục ID ${dto.categoryId}`);
    }

    await product.update({
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.sku !== undefined && { sku: dto.sku }),
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.current_price !== undefined && { current_price: dto.current_price }),
      ...(dto.stock_quantity !== undefined && { stock_quantity: dto.stock_quantity }),
      ...(dto.categoryId !== undefined && { category_id: dto.categoryId }),
    });

    return product;
  }

  async remove(id: number) {
    const product = await Product.findOne({ where: { id, deletedAt: null } });
    if (!product) throw new AppError(404, 'Sản phẩm không tồn tại hoặc đã bị xóa');

    await product.destroy(); // Soft delete enabled, sẽ set deletedAt mà không xóa bản ghi
    return { message: 'Đã xóa sản phẩm thành công' };
  }
}

export const productService = new ProductService();
