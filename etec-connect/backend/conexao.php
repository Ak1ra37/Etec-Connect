<?php
// backend/conexao.php

// Configuração de headers para CORS e JSON
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

// Resposta para requisições OPTIONS (pré-voo CORS)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Configurações do banco de dados (pode ser movido para um arquivo .env, mas mantido simples aqui)
$servername = "localhost";
$username = "root";
$password = "";
$dbname = "etec_connect";

// Inicializa a variável de conexão
$conn = null;

try {
    // Tenta criar a conexão
    $conn = new mysqli($servername, $username, $password, $dbname);
    
    // Verifica erro de conexão
    if ($conn->connect_error) {
        throw new Exception("Falha na conexão com o banco de dados: " . $conn->connect_error);
    }
    
    // Define o charset para UTF-8
    if (!$conn->set_charset("utf8")) {
        throw new Exception("Erro ao definir charset: " . $conn->error);
    }
    
    // Opcional: definir timezone da sessão (se necessário)
    // $conn->query("SET time_zone = '-03:00'");
    
} catch (Exception $e) {
    // Resposta de erro amigável (evita expor detalhes internos em produção)
    http_response_code(500);
    echo json_encode([
        "error" => true,
        "message" => "Erro interno no servidor. Tente novamente mais tarde.",
        "debug" => $e->getMessage() // Remova esta linha em produção
    ]);
    exit();
}

// A variável $conn está disponível para inclusão em outros scripts
?>