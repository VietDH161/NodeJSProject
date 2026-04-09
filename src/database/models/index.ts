import { sequelize } from '../../config/database';
import { User } from './User.model';
import { Profile } from './Profile.model';
import { VerificationToken } from './VerificationToken.model';
import { Category } from './Category.model';
import { Product } from './Product.model';
import { ProductImage } from './ProductImage.model';
import { Order } from './Order.model';
import { OrderItem } from './OrderItem.model';
import { Cart } from './Cart.model';
import { CartItem } from './CartItem.model';
import { Payment } from './Payment.model';
import { Invoice } from './Invoice.model';
import { Review } from './Review.model';

sequelize.addModels([
  User,
  Profile,
  VerificationToken,
  Category,
  Product,
  ProductImage,
  Order,
  OrderItem,
  Cart,
  CartItem,
  Payment,
  Invoice,
  Review,
]);

// ── User ──────────────────────────────────────────────────────────────────────
User.hasOne(Profile, { foreignKey: 'user_id', as: 'profile', onDelete: 'CASCADE' });
Profile.belongsTo(User, { foreignKey: 'user_id' });

User.hasMany(VerificationToken, { foreignKey: 'userId', onDelete: 'CASCADE' });
VerificationToken.belongsTo(User, { foreignKey: 'userId' });

User.hasOne(Cart, { foreignKey: 'user_id', as: 'cart' });
Cart.belongsTo(User, { foreignKey: 'user_id' });

User.hasMany(Order, { foreignKey: 'user_id', as: 'orders' });
Order.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(Payment, { foreignKey: 'user_id' });
Payment.belongsTo(User, { foreignKey: 'user_id' });

User.hasMany(Invoice, { foreignKey: 'user_id' });
Invoice.belongsTo(User, { foreignKey: 'user_id' });

User.hasMany(Review, { foreignKey: 'user_id' });
Review.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// ── Category  ───────────────────────────────────────────────────────────────
Category.hasMany(Category, { foreignKey: 'parentId', as: 'children' });
Category.belongsTo(Category, { foreignKey: 'parentId', as: 'parent' });
Category.hasMany(Product, { foreignKey: 'category_id', as: 'products' });

// ── Product ───────────────────────────────────────────────────────────────────
Product.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });
Product.hasMany(ProductImage, { foreignKey: 'product_id', as: 'images', onDelete: 'CASCADE' });
ProductImage.belongsTo(Product, { foreignKey: 'product_id' });
Product.hasMany(OrderItem, { foreignKey: 'product_id', as: 'order_items' });
Product.hasMany(CartItem, { foreignKey: 'product_id', as: 'cart_items' });
Product.hasMany(Review, { foreignKey: 'product_id', as: 'reviews' });
Review.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

// ── Order ─────────────────────────────────────────────────────────────────────
Order.hasMany(OrderItem, { foreignKey: 'order_id', as: 'order_items' });
OrderItem.belongsTo(Order, { foreignKey: 'order_id' });
OrderItem.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });
Order.hasOne(Payment, { foreignKey: 'order_id', as: 'payment' });
Payment.belongsTo(Order, { foreignKey: 'order_id' });
Order.hasOne(Invoice, { foreignKey: 'order_id', as: 'invoice' });
Invoice.belongsTo(Order, { foreignKey: 'order_id' });
Order.hasMany(Review, { foreignKey: 'order_id' });
Review.belongsTo(Order, { foreignKey: 'order_id' });

// ── Cart ──────────────────────────────────────────────────────────────────────
Cart.hasMany(CartItem, { foreignKey: 'cart_id', as: 'items', onDelete: 'CASCADE' });
CartItem.belongsTo(Cart, { foreignKey: 'cart_id' });
CartItem.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

export {
  User,
  Profile,
  VerificationToken,
  Category,
  Product,
  ProductImage,
  Order,
  OrderItem,
  Cart,
  CartItem,
  Payment,
  Invoice,
  Review,
};
