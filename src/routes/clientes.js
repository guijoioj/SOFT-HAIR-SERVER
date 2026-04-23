const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { authMiddleware } = require('../middleware/auth');
const { query, queryOne, queryRun } = require('../config/database');

// Listar clientes
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { search, ativo } = req.query;
    const salaoId = req.salaoId;

    let sql = 'SELECT * FROM clientes WHERE salao_id = $1';
    const params = [salaoId];

    if (ativo !== undefined) {
      sql += ' AND ativo = $2';
      params.push(ativo === 'true');
    }

    if (search) {
      sql += ` AND (nome ILIKE $${params.length + 1} OR telefone ILIKE $${params.length + 1} OR email ILIKE $${params.length + 1})`;
      params.push(`%${search}%`);
    }

    sql += ' ORDER BY nome ASC';

    const clientes = await query(sql, params);

    res.json({ success: true, data: clientes });
  } catch (error) {
    console.error('Erro ao listar clientes:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Obter cliente por ID
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const salaoId = req.salaoId;

    const cliente = await queryOne(
      'SELECT * FROM clientes WHERE id = $1 AND salao_id = $2',
      [id, salaoId]
    );

    if (!cliente) {
      return res.status(404).json({ success: false, error: 'Cliente não encontrado' });
    }

    res.json({ success: true, data: cliente });
  } catch (error) {
    console.error('Erro ao obter cliente:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Criar cliente
router.post('/', authMiddleware, [
  body('nome').notEmpty().withMessage('Nome é obrigatório'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const salaoId = req.salaoId;
    const { nome, telefone, email, cpf, endereco, data_nascimento, observacoes } = req.body;

    const result = await query(
      `INSERT INTO clientes (salao_id, nome, telefone, email, cpf, endereco, data_nascimento, observacoes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [salaoId, nome, telefone, email, cpf, endereco, data_nascimento, observacoes]
    );

    res.status(201).json({ success: true, data: result[0] });
  } catch (error) {
    console.error('Erro ao criar cliente:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Atualizar cliente
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const salaoId = req.salaoId;
    const { nome, telefone, email, cpf, endereco, data_nascimento, observacoes, ativo } = req.body;

    const result = await query(
      `UPDATE clientes SET
        nome = $1, telefone = $2, email = $3, cpf = $4,
        endereco = $5, data_nascimento = $6, observacoes = $7, ativo = $8
       WHERE id = $9 AND salao_id = $10
       RETURNING *`,
      [nome, telefone, email, cpf, endereco, data_nascimento, observacoes, ativo, id, salaoId]
    );

    if (result.length === 0) {
      return res.status(404).json({ success: false, error: 'Cliente não encontrado' });
    }

    res.json({ success: true, data: result[0] });
  } catch (error) {
    console.error('Erro ao atualizar cliente:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Deletar cliente (soft delete)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const salaoId = req.salaoId;

    const result = await query(
      'UPDATE clientes SET ativo = false WHERE id = $1 AND salao_id = $2 RETURNING *',
      [id, salaoId]
    );

    if (result.length === 0) {
      return res.status(404).json({ success: false, error: 'Cliente não encontrado' });
    }

    res.json({ success: true, message: 'Cliente desativado com sucesso' });
  } catch (error) {
    console.error('Erro ao deletar cliente:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
