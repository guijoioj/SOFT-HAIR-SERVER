const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { query } = require('../config/database');

// Obter mudanças desde a última sincronização
router.get('/changes', authMiddleware, async (req, res) => {
  try {
    const { since, tables } = req.query;
    const salaoId = req.salaoId;

    if (!since) {
      return res.status(400).json({
        success: false,
        error: 'Parâmetro since é obrigatório'
      });
    }

    const sinceDate = new Date(since);
    const tableList = tables ? tables.split(',') : [
      'clientes', 'profissionais', 'servicos', 'produtos',
      'agendamentos', 'vendas', 'comissoes'
    ];

    const changes = {};

    for (const table of tableList) {
      // Verificar se tabela existe e tem salao_id
      const tableInfo = await query(`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_name = $1 AND column_name = 'salao_id'
      `, [table]);

      if (tableInfo.length === 0) continue;

      const rows = await query(`
        SELECT * FROM ${table}
        WHERE salao_id = $1 AND updated_at > $2
        ORDER BY updated_at ASC
      `, [salaoId, sinceDate]);

      changes[table] = rows;
    }

    res.json({
      success: true,
      data: changes,
      syncTimestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Erro ao obter mudanças:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Enviar mudanças do cliente para o servidor
router.post('/push', authMiddleware, async (req, res) => {
  try {
    const { changes } = req.body;
    const salaoId = req.salaoId;

    if (!changes || !Array.isArray(changes)) {
      return res.status(400).json({
        success: false,
        error: 'Changes deve ser um array'
      });
    }

    const results = [];

    for (const change of changes) {
      const { table, operation, data } = change;

      try {
        let result;

        switch (operation) {
          case 'INSERT':
            const insertColumns = Object.keys(data).join(', ');
            const insertValues = Object.values(data);
            const insertPlaceholders = insertValues.map((_, i) => `$${i + 2}`).join(', ');

            result = await query(`
              INSERT INTO ${table} (${insertColumns}, salao_id)
              VALUES (${insertPlaceholders}, $1)
              RETURNING *
            `, [salaoId, ...insertValues]);
            break;

          case 'UPDATE':
            const updateId = data.id;
            delete data.id;
            const updateSet = Object.keys(data).map((k, i) => `${k} = $${i + 3}`).join(', ');
            const updateValues = Object.values(data);

            result = await query(`
              UPDATE ${table}
              SET ${updateSet}, updated_at = CURRENT_TIMESTAMP
              WHERE id = $2 AND salao_id = $1
              RETURNING *
            `, [salaoId, updateId, ...updateValues]);
            break;

          case 'DELETE':
            result = await query(`
              DELETE FROM ${table}
              WHERE id = $2 AND salao_id = $1
              RETURNING id
            `, [salaoId, data.id]);
            break;
        }

        results.push({
          table,
          operation,
          success: true,
          data: result
        });
      } catch (error) {
        results.push({
          table,
          operation,
          success: false,
          error: error.message
        });
      }
    }

    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    console.error('Erro ao processar mudanças:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Obter timestamp da última sincronização
router.get('/last-sync', authMiddleware, async (req, res) => {
  try {
    const salaoId = req.salaoId;

    const result = await query(`
      SELECT MAX(sync_timestamp) as last_sync
      FROM sync_log
      WHERE salao_id = $1
    `, [salaoId]);

    res.json({
      success: true,
      data: {
        lastSync: result[0]?.last_sync || null
      }
    });
  } catch (error) {
    console.error('Erro ao obter última sincronização:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Resetar dados do salão (para re-sync completo)
router.post('/reset', authMiddleware, async (req, res) => {
  try {
    const salaoId = req.salaoId;

    // Marcar todos os registros como não sincronizados
    await query(`
      UPDATE sync_log
      SET client_synced = false
      WHERE salao_id = $1
    `, [salaoId]);

    res.json({
      success: true,
      message: 'Sincronização resetada. Re-sync completo necessário.'
    });
  } catch (error) {
    console.error('Erro ao resetar sincronização:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
