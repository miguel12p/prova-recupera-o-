// Apaga os dados e cadastra alguns instrumentos e vendas de exemplo.
// Uso: npm run db:seed
import { abrirBanco, executar } from './db.ts'
import { criarInstrumento, registrarVenda } from './servicos.ts'

await abrirBanco()
executar('DELETE FROM vendas_musica')
executar('DELETE FROM instrumentos')
executar("DELETE FROM sqlite_sequence WHERE name IN ('instrumentos', 'vendas_musica')")

const exemplos = [
  { nome: 'Violão Yamaha F310', categoria: 'Cordas', preco: 1299.9, estoque: 8 },
  { nome: 'Guitarra Squier Stratocaster', categoria: 'Cordas', preco: 2890, estoque: 4 },
  { nome: 'Baixo Ibanez GSR200', categoria: 'Cordas', preco: 3199, estoque: 3 },
  { nome: 'Violino Eagle VE441 4/4', categoria: 'Cordas', preco: 1450, estoque: 5 },
  { nome: 'Teclado Casio CT-S300', categoria: 'Teclas', preco: 1199, estoque: 6 },
  { nome: 'Piano Digital Yamaha P-45', categoria: 'Teclas', preco: 3290, estoque: 3 },
  { nome: 'Teclado Roland GO:KEYS', categoria: 'Teclas', preco: 2490, estoque: 4 },
  { nome: 'Bateria Pearl Roadshow', categoria: 'Percussão', preco: 4890, estoque: 2 },
  { nome: 'Cajón Gope Standard', categoria: 'Percussão', preco: 389.9, estoque: 10 },
  { nome: 'Pandeiro Contemporânea 10"', categoria: 'Percussão', preco: 139.9, estoque: 15 },
  { nome: 'Caixa de Bateria Odery 14"', categoria: 'Percussão', preco: 459, estoque: 4 },
] as const

for (const e of exemplos) criarInstrumento({ ...e })

// As vendas passam pelas mesmas regras do sistema (valor_total calculado e estoque baixado).
registrarVenda({ instrumento_id: 1, nome_cliente: 'Carlos Eduardo Lima', quantidade: 2 })
registrarVenda({ instrumento_id: 5, nome_cliente: 'Mariana Souza', quantidade: 1 })
registrarVenda({ instrumento_id: 9, nome_cliente: 'Rafael Teixeira', quantidade: 3 })
registrarVenda({ instrumento_id: 6, nome_cliente: 'Juliana Prado', quantidade: 1 })

console.log('Dados de exemplo cadastrados.')
