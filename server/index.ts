// Servidor da API (Express). O React (Vite) conversa com ele pelas rotas /api/...
import express, { type NextFunction, type Request, type Response } from 'express'
import { ARQUIVO_BANCO, abrirBanco } from './db.ts'
import * as servicos from './servicos.ts'
import { ErroApi, lerId, validarCategoriaFiltro, validarInstrumento, validarPeriodo, validarVenda } from './validacao.ts'

const PORTA = Number(process.env.PORT ?? 3001)

const app = express()
app.use(express.json())

function corpo(req: Request): Record<string, unknown> {
  return typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {}
}

// ---------------- Instrumentos (tabela 01)
app.get('/api/instrumentos', (req, res) => {
  res.json(servicos.listarInstrumentos(validarCategoriaFiltro(req.query.categoria)))
})

app.get('/api/instrumentos/:id', (req, res) => {
  res.json(servicos.buscarInstrumento(lerId(req.params.id)))
})

app.post('/api/instrumentos', (req, res) => {
  res.status(201).json(servicos.criarInstrumento(validarInstrumento(corpo(req))))
})

app.put('/api/instrumentos/:id', (req, res) => {
  res.json(servicos.atualizarInstrumento(lerId(req.params.id), validarInstrumento(corpo(req))))
})

app.delete('/api/instrumentos/:id', (req, res) => {
  servicos.excluirInstrumento(lerId(req.params.id))
  res.status(204).end()
})

// ---------------- Vendas (tabela 02)
app.get('/api/vendas', (req, res) => {
  res.json(servicos.listarVendas(validarCategoriaFiltro(req.query.categoria)))
})

app.get('/api/vendas/:id', (req, res) => {
  res.json(servicos.buscarVenda(lerId(req.params.id)))
})

app.post('/api/vendas', (req, res) => {
  res.status(201).json(servicos.registrarVenda(validarVenda(corpo(req))))
})

app.put('/api/vendas/:id', (req, res) => {
  res.json(servicos.atualizarVenda(lerId(req.params.id), validarVenda(corpo(req))))
})

app.delete('/api/vendas/:id', (req, res) => {
  servicos.excluirVenda(lerId(req.params.id))
  res.status(204).end()
})

// ---------------- Resumo (faturamento total e números do filtro)
app.get('/api/resumo', (req, res) => {
  res.json(servicos.gerarResumo(validarCategoriaFiltro(req.query.categoria)))
})

// ---------------- Financeiro (gráfico do mês e do ano)
app.get('/api/financeiro', (req, res) => {
  const { ano, mes } = validarPeriodo(req.query.ano, req.query.mes)
  res.json(servicos.gerarFinanceiro(ano, mes, validarCategoriaFiltro(req.query.categoria)))
})

// ---------------- Erros
app.use('/api', (_req, _res, next) => next(new ErroApi('Rota não encontrada.', 404)))

app.use((erro: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (erro instanceof ErroApi) {
    res.status(erro.status).json({ erro: erro.message, campos: erro.campos })
    return
  }
  if (typeof erro === 'object' && erro !== null && (erro as { type?: string }).type === 'entity.parse.failed') {
    res.status(400).json({ erro: 'JSON inválido no corpo da requisição.' })
    return
  }
  console.error(erro)
  res.status(500).json({ erro: 'Erro interno do servidor.' })
})

await abrirBanco()
const servidor = app.listen(PORTA, '127.0.0.1', () => {
  console.log(`API rodando em http://127.0.0.1:${PORTA}`)
  console.log(`Banco de dados: ${ARQUIVO_BANCO}`)
})

servidor.on('error', (erro: NodeJS.ErrnoException) => {
  if (erro.code === 'EADDRINUSE') {
    console.error(`\nA porta ${PORTA} já está em uso: provavelmente existe outro "npm run dev" aberto (versão antiga da API).`)
    console.error('Feche os outros terminais do projeto (Ctrl+C) e rode "npm run dev" de novo.\n')
  } else {
    console.error(erro)
  }
  process.exit(1)
})
