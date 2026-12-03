-- Dados de exemplo (gerados por `npm run db:seed`). Execute DEPOIS de schema.sql.
PRAGMA foreign_keys = ON;

INSERT INTO instrumentos (id, nome, categoria, preco, estoque) VALUES (1, 'Violão Yamaha F310', 'Cordas', 1299.9, 6);
INSERT INTO instrumentos (id, nome, categoria, preco, estoque) VALUES (2, 'Guitarra Squier Stratocaster', 'Cordas', 2890.0, 4);
INSERT INTO instrumentos (id, nome, categoria, preco, estoque) VALUES (3, 'Baixo Ibanez GSR200', 'Cordas', 3199.0, 3);
INSERT INTO instrumentos (id, nome, categoria, preco, estoque) VALUES (4, 'Violino Eagle VE441 4/4', 'Cordas', 1450.0, 5);
INSERT INTO instrumentos (id, nome, categoria, preco, estoque) VALUES (5, 'Teclado Casio CT-S300', 'Teclas', 1199.0, 5);
INSERT INTO instrumentos (id, nome, categoria, preco, estoque) VALUES (6, 'Piano Digital Yamaha P-45', 'Teclas', 3290.0, 2);
INSERT INTO instrumentos (id, nome, categoria, preco, estoque) VALUES (7, 'Teclado Roland GO:KEYS', 'Teclas', 2490.0, 4);
INSERT INTO instrumentos (id, nome, categoria, preco, estoque) VALUES (8, 'Bateria Pearl Roadshow', 'Percussão', 4890.0, 2);
INSERT INTO instrumentos (id, nome, categoria, preco, estoque) VALUES (9, 'Cajón Gope Standard', 'Percussão', 389.9, 7);
INSERT INTO instrumentos (id, nome, categoria, preco, estoque) VALUES (10, 'Pandeiro Contemporânea 10"', 'Percussão', 139.9, 15);
INSERT INTO instrumentos (id, nome, categoria, preco, estoque) VALUES (11, 'Caixa de Bateria Odery 14"', 'Percussão', 459.0, 4);

INSERT INTO vendas_musica (id, instrumento_id, nome_cliente, quantidade, valor_total, data_venda) VALUES (1, 1, 'Carlos Eduardo Lima', 2, 2599.8, '2026-12-03 10:54:47');
INSERT INTO vendas_musica (id, instrumento_id, nome_cliente, quantidade, valor_total, data_venda) VALUES (2, 5, 'Mariana Souza', 1, 1199.0, '2026-12-03 10:54:47');
INSERT INTO vendas_musica (id, instrumento_id, nome_cliente, quantidade, valor_total, data_venda) VALUES (3, 9, 'Rafael Teixeira', 3, 1169.7, '2026-12-03 10:54:47');
INSERT INTO vendas_musica (id, instrumento_id, nome_cliente, quantidade, valor_total, data_venda) VALUES (4, 6, 'Juliana Prado', 1, 3290.0, '2026-12-03 10:54:47');
