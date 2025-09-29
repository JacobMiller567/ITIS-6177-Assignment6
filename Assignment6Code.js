const express = require('express');
const app = express();
const port = 3000;

const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const { body, param, validationResult } = require('express-validator');
const cors = require('cors');

const mariadb = require('mariadb');
const pool = mariadb.createPool({
    host: 'localhost',
    user: 'root',
    password: 'root',
    database: 'sample',
    port: 3306,
    connectionLimit: 5
});


// connect to the database
// perform the request that you need (SQL)
// define the header
// res.json(rows);


async function runQuery(query, params = []) {
    let conn;
    try {
        conn = await pool.getConnection();
        const rows = await conn.query(query, params);
        return rows;
    } catch (err) {
        throw err;
    } finally {
        if (conn) conn.release();
    }
}

const options = {
    swaggerDefinition: {
        info: {
            title: 'Sample Rest API',
            version: '1.0.0',
            description: 'API documenation for Sample App'
        },  
       // host: 'localhost:3000',
        //basePath: '/',

    },
    apis: ['./Assignment6Code.js'],
};


app.get('/', (req, res) => {
  res.send('Go to /docs for Swagger UI');
});

/**
 * @swagger
 * /agents:
 *     get:
 *       description: Returns all agents
 *       produces: 
 *          - application/json
 *       responses:
 *          200:
 *              description: Array of agents
 */
app.get('/agents', async (req, res) => {
    try {
        const rows = await runQuery('SELECT * FROM agents');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message});
    }
});
const specs = swaggerJsdoc(options);
app.use('/docs', swaggerUi.serve, swaggerUi.setup(specs));
app.use(cors());
app.use(express.json());  

/**
 * @swagger
 * /company:
 *     get:
 *       description: Returns all companies
 *       produces: 
 *          - application/json
 *       responses:
 *          200:
 *              description: Array of companies
 */
app.get('/company', async (req, res) => {
    try {
        const rows = await runQuery('SELECT * FROM company');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message});
    }
});

/**
 * @swagger
 * /customer:
 *     get:
 *       description: Returns all customers
 *       produces: 
 *          - application/json
 *       responses:
 *          200:
 *              description: Array of customers
 */
app.get('/customer', async (req, res) => {
    try {
        const rows = await runQuery('SELECT * FROM customer');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message});
    }
});

/**
 * @swagger
 * /foods:
 *     get:
 *       description: Returns all foods
 *       produces: 
 *          - application/json
 *       responses:
 *          200:
 *              description: Array of foods
 */
app.get('/foods', async (req, res) => {
    try {
        const rows = await runQuery('SELECT * FROM foods');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message});
    }
});



/*--------------------- POST: FOOD --------------------- */

/**
 * @swagger
 * /foods:
 *   post:
 *     summary: Create a new food item
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - ITEM_NAME
 *               - ITEM_UNIT
 *               - COMPANY_ID
 *             properties:
 *               ITEM_NAME:
 *                 type: string
 *               ITEM_UNIT:
 *                 type: string
 *               COMPANY_ID:
 *                 type: string
 *     responses:
 *       201:
 *         description: Food item created
 */
app.post(
  '/foods',
  body('ITEM_NAME').trim().notEmpty().withMessage('ITEM_NAME is required'),
  body('ITEM_UNIT').trim().notEmpty().withMessage('ITEM_UNIT is required'),
  body('COMPANY_ID').trim().notEmpty().withMessage('COMPANY_ID is required'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { ITEM_NAME, ITEM_UNIT, COMPANY_ID } = req.body;

    try {
      await runQuery(
        `INSERT INTO foods (ITEM_NAME, ITEM_UNIT, COMPANY_ID) VALUES (?, ?, ?)`,
        [ITEM_NAME, ITEM_UNIT, COMPANY_ID]
      );
      res.status(201).json({ message: 'Food created' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

/*--------------------- PATCH: FOOD --------------------- */

/**
 * @swagger
 * /foods/{id}:
 *   patch:
 *     summary: Partially update a food item by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               ITEM_NAME:
 *                 type: string
 *               ITEM_UNIT:
 *                 type: string
 *               COMPANY_ID:
 *                 type: string
 *     responses:
 *       200:
 *         description: Food item updated
 *       400:
 *         description: No fields to update or bad request
 *       404:
 *         description: Food item not found
 */
app.patch('/foods/:id',
  param('id').trim().notEmpty().withMessage('ID is required'),
  body('ITEM_NAME').optional().trim(),
  body('ITEM_UNIT').optional().trim(),
  body('COMPANY_ID').optional().trim(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const updates = [];
    const params = [];

    ['ITEM_NAME', 'ITEM_UNIT', 'COMPANY_ID'].forEach(field => {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    });

    if (updates.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    params.push(req.params.id);

    try {
      const result = await runQuery(
        `UPDATE foods SET ${updates.join(', ')} WHERE id = ?`,
        params
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Food not found' });
      }

      res.json({ message: 'Food updated' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

/*--------------------- PUT: FOODS --------------------- */
/**
 * @swagger
 * /foods/{id}:
 *   put:
 *     summary: Update a food item
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         type: string
 *       - in: body
 *         name: food
 *         required: true
 *         schema:
 *           type: object
 *           required:
 *             - ITEM_NAME
 *             - ITEM_UNIT
 *           properties:
 *             ITEM_NAME:
 *               type: string
 *             ITEM_UNIT:
 *               type: string
 *             COMPANY_ID:
 *               type: string
 *     responses:
 *       200:
 *         description: Food item fully updated
 */
app.put('/foods/:id',
  param('id').trim().notEmpty().withMessage('ID is required'),
  body('ITEM_NAME').trim().notEmpty().withMessage('ITEM_NAME is required'),
  body('ITEM_UNIT').trim().notEmpty().withMessage('ITEM_UNIT is required'),
  body('COMPANY_ID').optional().trim(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { ITEM_NAME, ITEM_UNIT, COMPANY_ID } = req.body;

    try {
      const result = await runQuery(
        `UPDATE foods SET ITEM_NAME = ?, ITEM_UNIT = ?, COMPANY_ID = ? WHERE ITEM_ID = ?`,
        [ITEM_NAME, ITEM_UNIT, COMPANY_ID || null, req.params.id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: 'Item not found' });
      }

      res.json({ message: 'Food updated' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

/*--------------------- DELETE: FOODS --------------------- */
/**
 * @swagger
 * /foods/{id}:
 *   delete:
 *     summary: Delete a food item
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Food is deleted
 */
app.delete('/foods/:id', async (req, res) => {
    try {
        const result = await runQuery('DELETE FROM foods WHERE ITEM_ID = ?', [req.params.id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Item not found' });
        }

        res.json({ message: 'Item deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(port, ()=> {
    console.log(`Example app listening at http://localhost:${port}`);
});