# Loja de Instrumentos Musicais — Vendas e Estoque

Prova Prática de Recuperação — Desenvolvimento de Sistema Web
**Protocolo:** REC-EM-4ZGC1B · **Aluno:** Miguel Pimenta de Brito

Sistema para cadastrar instrumentos em estoque e registrar vendas na loja.

- **Interface:** React + Vite + TypeScript
- **API:** Node.js + Express (TypeScript)
- **Banco de dados:** SQLite (arquivo `banco_dados/loja_instrumentos.db`), acessado com a biblioteca `sql.js`

Os dados ficam gravados no arquivo `.db`: não somem ao atualizar ou fechar a página.

## Como rodar

Requisito: [Node.js](https://nodejs.org) versão 18 ou superior (testado no Node 22).

```bash
cd projeto
npm install
npm run dev
```

Depois abra **http://localhost:5173** no navegador.

O comando `npm run dev` sobe duas coisas ao mesmo tempo:

| Parte | Endereço | O que faz |
|-------|----------|-----------|
| WEB (Vite + React) | http://localhost:5173 | Interface do sistema |
| API (Express) | http://127.0.0.1:3001 | Regras de negócio e acesso ao SQLite |

O Vite repassa automaticamente as chamadas `/api/...` para a API.

### Se der erro ao abrir

- **"Rota não encontrada"** ou **"porta já está em uso"**: existe outro `npm run dev` antigo aberto. Feche todos os terminais do projeto (Ctrl+C; no Windows, se precisar, `taskkill /F /IM node.exe`) e rode `npm run dev` de novo. A interface sempre abre em http://localhost:5173.

### Outros comandos

| Comando | Para que serve |
|---------|----------------|
| `npm run db:seed` | Apaga os dados e recria instrumentos e vendas de exemplo |
| `npm run typecheck` | Confere os tipos do TypeScript (interface e servidor) |
| `npm run build` | Gera a versão de produção da interface (pasta `dist/`) |

Se o arquivo do banco não existir, ele é criado automaticamente (com as tabelas vazias) na primeira execução.

## Banco de dados

Pasta `banco_dados/`:

- `loja_instrumentos.db` — banco SQLite já com dados de exemplo
- `schema.sql` — script de criação das 2 tabelas
- `dados_exemplo.sql` — inserts de exemplo (rodar depois do `schema.sql`)

Tabelas (ligadas por chave estrangeira):

- **instrumentos** — `id`, `nome`, `categoria` (Cordas, Teclas ou Percussão), `preco`, `estoque`
- **vendas_musica** — `id`, `instrumento_id` (FK → instrumentos.id), `nome_cliente`, `quantidade`, `valor_total`, `data_venda`

## Funcionalidades

- CRUD completo de **instrumentos** e de **vendas** (cadastrar, listar, editar e excluir)
- Filtro por categoria (Cordas, Teclas, Percussão) e **faturamento total** em destaque
- **Regra 1:** bloqueia venda com quantidade maior que o estoque disponível
- **Regra 2:** calcula `valor_total` (preço × quantidade) e diminui o estoque no banco
- Campos obrigatórios vazios ficam destacados antes mesmo de enviar o formulário
- Aba **Financeiro**: gráficos de barras com o valor vendido **por dia do mês** e **por mês do ano**, com total do mês e do ano (escolha mês/ano e respeita o filtro de categoria; atualiza sozinho ao registrar, editar ou excluir vendas)
- Layout responsivo (no celular as tabelas viram cartões), em verde petróleo

### Decisões de regra de negócio

- Editar uma venda devolve ao estoque as unidades antigas e aplica as regras de novo (estoque suficiente e `valor_total` recalculado).
- Excluir uma venda devolve as unidades ao estoque.
- Não é possível excluir um instrumento que já tenha vendas (a API responde com erro 409 e uma mensagem explicando).
- As validações existem na interface **e** na API (a API nunca confia só no navegador).

## Rotas da API

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/instrumentos?categoria=` | Lista (com filtro opcional) |
| POST | `/api/instrumentos` | Cadastra |
| PUT | `/api/instrumentos/:id` | Edita |
| DELETE | `/api/instrumentos/:id` | Exclui |
| GET | `/api/vendas?categoria=` | Lista vendas (com filtro opcional pela categoria do instrumento) |
| POST | `/api/vendas` | Registra venda (valida estoque, calcula total, baixa estoque) |
| PUT | `/api/vendas/:id` | Edita venda |
| DELETE | `/api/vendas/:id` | Exclui venda e devolve ao estoque |
| GET | `/api/resumo?categoria=` | Faturamento total e números do filtro |
| GET | `/api/financeiro?ano=&mes=&categoria=` | Total vendido por dia (mês) e por mês (ano) para os gráficos |

## Estrutura

```
projeto/
├── server/            # API (Express + SQLite)
│   ├── index.ts       # rotas
│   ├── servicos.ts    # regras de negócio e SQL
│   ├── validacao.ts   # validação dos dados
│   ├── db.ts          # conexão e gravação do arquivo .db
│   └── seed.ts        # dados de exemplo
├── src/               # interface React
│   ├── App.tsx
│   ├── api.ts         # chamadas à API
│   ├── types.ts
│   └── components/    # formulários, tabelas e resumo
└── vite.config.ts     # proxy /api -> servidor
```
