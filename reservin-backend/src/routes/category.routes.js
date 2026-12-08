const express = require("express");
const router = express.Router();
const { getAllCategories } = require("../controllers/category.controller");

// Publik: siapa saja bisa lihat daftar kategori (untuk filter di halaman depan)
router.get("/", getAllCategories);

module.exports = router;
