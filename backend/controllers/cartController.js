const asyncHandler = require('express-async-handler');
const Cart = require('../models/cartModel');
const Product = require('../models/productModel');

const populateCart = async (cart) => {
    if (!cart) return null;
    const populated = await cart.populate('items.product');
    const total = populated.items.reduce((sum, item) => {
        const price = item.product ? item.product.price : 0;
        return sum + price * item.quantity;
    }, 0);
    return { ...populated.toObject(), total };
};

const getCart = asyncHandler(async (req, res) => {
    const cart = await Cart.findOne({ user: req.user.id });
    const data = await populateCart(cart) || { items: [], total: 0 };
    return res.status(200).json(data);
});

const addToCart = asyncHandler(async (req, res) => {
    const { productId, quantity } = req.body;
    if (!productId) {
        return res.status(400).json({ message: 'Product is required' });
    }
    const product = await Product.findById(productId);
    if (!product) {
        return res.status(404).json({ message: 'Product not found' });
    }
    const qty = quantity ? Number(quantity) : 1;
    let cart = await Cart.findOne({ user: req.user.id });
    if (!cart) {
        cart = await Cart.create({
            user: req.user.id,
            items: [{ product: product._id, quantity: qty }],
        });
    } else {
        const existingItem = cart.items.find((item) => item.product.toString() === productId);
        if (existingItem) {
            existingItem.quantity += qty;
        } else {
            cart.items.push({ product: product._id, quantity: qty });
        }
        await cart.save();
    }
    const data = await populateCart(cart);
    return res.status(200).json(data);
});

const removeFromCart = asyncHandler(async (req, res) => {
    const { productId } = req.body;
    if (!productId) {
        return res.status(400).json({ message: 'Product is required' });
    }
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) {
        return res.status(200).json({ items: [], total: 0 });
    }
    cart.items = cart.items.filter((item) => item.product.toString() !== productId);
    await cart.save();
    const data = await populateCart(cart);
    return res.status(200).json(data);
});

module.exports = {
    getCart,
    addToCart,
    removeFromCart,
};
