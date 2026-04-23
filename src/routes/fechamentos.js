const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { query } = require('../config/database');

// Listar
router.get('/', authMiddleware, async (req, res) => {
  try {
    const salaoId = req.salaoId;
    const table = req.path.split('/')[1] || '';
    const results = await query(`SELECT * FROM ${table} WHERE salao_id = $1`, [salaoId]);
    res.json({ success: true, data: results });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Criar
router.post('/', authMiddleware, async (req, res) => {
  try {
    res.json({ success: true, message: 'Implementar criação' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Atualizar
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    res.json({ success: true, message: 'Implementar atualização' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Deletar
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    res.json({ success: true, message: 'Implementar deleção' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
