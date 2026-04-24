-- ========================================
-- ETEC CONNECT - BANCO DE DADOS SIMPLES
-- ========================================

-- Criar banco de dados
CREATE DATABASE IF NOT EXISTS etec_connect;
USE etec_connect;

-- ========================================
-- 1. USUÁRIOS
-- ========================================
CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tipo VARCHAR(20) NOT NULL,
    nome VARCHAR(100) NOT NULL,
    documento VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL,
    data_cadastro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 2. AVISOS
-- ========================================
CREATE TABLE IF NOT EXISTS avisos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(200) NOT NULL,
    conteudo TEXT NOT NULL,
    importancia VARCHAR(20) DEFAULT 'Normal',
    destino VARCHAR(20) DEFAULT 'Todos',
    data TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 3. EVENTOS
-- ========================================
CREATE TABLE IF NOT EXISTS eventos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(200) NOT NULL,
    data DATE NOT NULL,
    hora VARCHAR(10),
    local VARCHAR(100),
    descricao TEXT,
    publico VARCHAR(20) DEFAULT 'Todos'
);

-- ========================================
-- 4. HORÁRIOS
-- ========================================
CREATE TABLE IF NOT EXISTS horarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    turma VARCHAR(50) NOT NULL,
    dia VARCHAR(20) NOT NULL,
    horario VARCHAR(20) NOT NULL,
    disciplina VARCHAR(100) NOT NULL,
    professor VARCHAR(100),
    sala VARCHAR(20)
);

-- ========================================
-- 5. SOLICITAÇÕES
-- ========================================
CREATE TABLE IF NOT EXISTS solicitacoes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    aluno VARCHAR(100) NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    detalhes TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'pendente',
    data TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 6. MENÇÕES (NOTAS)
-- ========================================
CREATE TABLE IF NOT EXISTS mencoes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    aluno VARCHAR(100) NOT NULL,
    disciplina VARCHAR(100) NOT NULL,
    mencao VARCHAR(5) NOT NULL,
    turma VARCHAR(50),
    professor VARCHAR(100),
    data TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- 7. MENSAGENS (CHAT)
-- ========================================
CREATE TABLE IF NOT EXISTS mensagens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    remetente VARCHAR(100) NOT NULL,
    tipo VARCHAR(20) NOT NULL,
    mensagem TEXT NOT NULL,
    data TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========================================
-- INSERIR DADOS PADRÃO
-- ========================================

-- Usuários (senha: 123456)
INSERT INTO usuarios (tipo, nome, documento, email, senha) VALUES
('coordenacao', 'Coordenador', 'coord123', 'coord@etec.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'),
('professor', 'Professor', 'prof123', 'prof@etec.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'),
('aluno', 'João Aluno', 'aluno123', 'aluno@etec.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');

-- Avisos
INSERT INTO avisos (titulo, conteudo, importancia) VALUES
('Bem-vindos ao ETEC Connect!', 'A plataforma está no ar!', 'Importante'),
('Reunião de Pais', 'Dia 15/05 às 19h no auditório.', 'Importante'),
('Semana de Provas', 'Início dia 20/06.', 'Normal');

-- Eventos
INSERT INTO eventos (titulo, data, hora, local, descricao) VALUES
('Feira de Profissões', '2025-06-10', '09:00', 'Auditório', 'Venha conhecer as oportunidades!'),
('Hackathon', '2025-06-25', '08:00', 'Laboratório', 'Maratona de programação.');

-- Horários
INSERT INTO horarios (turma, dia, horario, disciplina, professor, sala) VALUES
('DS-2M', 'Segunda-feira', '07:30-08:20', 'Programação Web', 'Prof. Carlos', 'Lab 101'),
('DS-2M', 'Segunda-feira', '08:20-09:10', 'Banco de Dados', 'Profa. Mariana', 'Lab 102'),
('DS-2M', 'Terça-feira', '07:30-08:20', 'Análise de Sistemas', 'Prof. Ricardo', 'Sala 203');

-- Mensagens iniciais
INSERT INTO mensagens (remetente, tipo, mensagem) VALUES
('Coordenação', 'coordenacao', 'Bem-vindos ao chat do ETEC Connect!');

-- ========================================
-- FIM
-- ========================================