const { body, param, query, validationResult } = require('express-validator');

function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  return next();
}

const idParam = (name = 'id') => [
  param(name).isInt({ min: 1 }).withMessage(`${name} must be a positive integer`),
];

const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }).withMessage('Name must be at most 100 characters'),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('phone').optional().isLength({ max: 20 }).withMessage('Phone must be at most 20 characters'),
];

const loginValidation = [
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

const categoryValidation = [
  body('name').trim().notEmpty().withMessage('Category name is required').isLength({ max: 100 }),
  body('description').optional({ nullable: true }).isLength({ max: 500 }),
  body('image_url').optional({ nullable: true }).isLength({ max: 500 }),
];
const categoryUpdateValidation = [
  body('name').optional().trim().notEmpty().withMessage('Category name cannot be empty').isLength({ max: 100 }),
  body('description').optional({ nullable: true }).isLength({ max: 500 }),
  body('image_url').optional({ nullable: true }).isLength({ max: 500 }),
];

const productValidation = [
  body('name').trim().notEmpty().withMessage('Product name is required').isLength({ max: 200 }),
  body('price').isFloat({ gt: 0 }).withMessage('Price must be greater than 0'),
  body('compare_price').optional({ nullable: true }).isFloat({ gt: 0 }).withMessage('Compare price must be greater than 0'),
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('category_id').isInt({ min: 1 }).withMessage('category_id must be a positive integer'),
  body('brand').optional({ nullable: true }).isLength({ max: 100 }),
  body('description').optional({ nullable: true }).isLength({ max: 5000 }),
  body('image_url').optional({ nullable: true }).isLength({ max: 500 }),
  body('is_featured').optional().isBoolean().withMessage('is_featured must be boolean'),
  body('is_active').optional().isBoolean().withMessage('is_active must be boolean'),
];
const productUpdateValidation = [
  body('name').optional().trim().notEmpty().withMessage('Product name cannot be empty').isLength({ max: 200 }),
  body('price').optional().isFloat({ gt: 0 }).withMessage('Price must be greater than 0'),
  body('compare_price').optional({ nullable: true }).isFloat({ gt: 0 }).withMessage('Compare price must be greater than 0'),
  body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('category_id').optional().isInt({ min: 1 }).withMessage('category_id must be a positive integer'),
  body('brand').optional({ nullable: true }).isLength({ max: 100 }),
  body('description').optional({ nullable: true }).isLength({ max: 5000 }),
  body('image_url').optional({ nullable: true }).isLength({ max: 500 }),
  body('is_featured').optional().isBoolean().withMessage('is_featured must be boolean'),
  body('is_active').optional().isBoolean().withMessage('is_active must be boolean'),
];

const cartValidation = [
  body('product_id').isInt({ min: 1 }).withMessage('product_id must be a positive integer'),
  body('quantity').isInt({ min: 1, max: 99 }).withMessage('Quantity must be between 1 and 99'),
];
const cartQtyValidation = [body('quantity').isInt({ min: 1, max: 99 }).withMessage('Quantity must be between 1 and 99')];

const addressValidation = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('phone').trim().notEmpty().withMessage('Phone is required').isLength({ max: 20 }),
  body('address_line').trim().notEmpty().withMessage('Address is required').isLength({ max: 255 }),
  body('city').trim().notEmpty().withMessage('City is required').isLength({ max: 100 }),
  body('postal_code').optional({ nullable: true }).isLength({ max: 20 }),
  body('is_default').optional().isBoolean(),
];
const addressUpdateValidation = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty').isLength({ max: 100 }),
  body('phone').optional().trim().notEmpty().withMessage('Phone cannot be empty').isLength({ max: 20 }),
  body('address_line').optional().trim().notEmpty().withMessage('Address cannot be empty').isLength({ max: 255 }),
  body('city').optional().trim().notEmpty().withMessage('City cannot be empty').isLength({ max: 100 }),
  body('postal_code').optional({ nullable: true }).isLength({ max: 20 }),
  body('is_default').optional().isBoolean(),
];

const couponValidation = [
  body('code').trim().notEmpty().withMessage('Code is required').isLength({ max: 50 }),
  body('discount_type').isIn(['percent', 'fixed']).withMessage('discount_type must be percent or fixed'),
  body('discount_value').isFloat({ gt: 0 }).withMessage('discount_value must be greater than 0'),
  body('min_order').optional().isFloat({ min: 0 }).withMessage('min_order must be non-negative'),
  body('max_uses').optional({ nullable: true }).isInt({ min: 1 }).withMessage('max_uses must be a positive integer'),
  body('expires_at').optional({ nullable: true }).isISO8601().withMessage('expires_at must be a valid date'),
  body('is_active').optional().isBoolean(),
];
const couponUpdateValidation = [
  body('code').optional().trim().notEmpty().withMessage('Code cannot be empty').isLength({ max: 50 }),
  body('discount_type').optional().isIn(['percent', 'fixed']).withMessage('discount_type must be percent or fixed'),
  body('discount_value').optional().isFloat({ gt: 0 }).withMessage('discount_value must be greater than 0'),
  body('min_order').optional().isFloat({ min: 0 }),
  body('max_uses').optional({ nullable: true }).isInt({ min: 1 }),
  body('expires_at').optional({ nullable: true }).isISO8601().withMessage('expires_at must be a valid date'),
  body('is_active').optional().isBoolean(),
];

const orderValidation = [
  body('address_id').isInt({ min: 1 }).withMessage('address_id must be a positive integer'),
  body('coupon_code').optional({ nullable: true }).trim().isLength({ max: 50 }),
  body('payment_method').optional().isIn(['simulated_card', 'cash_on_delivery']).withMessage('payment_method must be simulated_card or cash_on_delivery'),
  body('items').optional().isArray().withMessage('items must be an array'),
  body('items.*.product_id').optional().isInt({ min: 1 }),
  body('items.*.quantity').optional().isInt({ min: 1, max: 99 }),
];

const reviewValidation = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').optional({ nullable: true }).isLength({ max: 1000 }).withMessage('Comment must be at most 1000 characters'),
];

const statusValidation = [
  body('status').isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']).withMessage('Invalid order status'),
];

module.exports = {
  handleValidationErrors, idParam, registerValidation, loginValidation,
  categoryValidation, categoryUpdateValidation, productValidation, productUpdateValidation,
  cartValidation, cartQtyValidation, addressValidation, addressUpdateValidation,
  couponValidation, couponUpdateValidation, orderValidation, reviewValidation, statusValidation,
};
