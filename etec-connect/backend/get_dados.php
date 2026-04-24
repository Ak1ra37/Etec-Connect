<?php
// backend/get_dados.php
require_once 'conexao.php';

// Permitir apenas requisições GET
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => true, 'message' => 'Método não permitido']);
    exit;
}

// Validar ID
$id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);
if (!$id || $id <= 0) {
    http_response_code(400);
    echo json_encode(['error' => true, 'message' => 'ID inválido ou não informado']);
    exit;
}

// Buscar usuário
$sql = "SELECT id, tipo, nome, documento, email, foto_perfil, curso, ano_modulo, turno, disciplinas, turmas, ativo 
        FROM usuarios WHERE id = ?";
$stmt = $conn->prepare($sql);
if (!$stmt) {
    http_response_code(500);
    echo json_encode(['error' => true, 'message' => 'Erro na preparação da consulta']);
    exit;
}

$stmt->bind_param("i", $id);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    http_response_code(404);
    echo json_encode(['error' => true, 'message' => 'Usuário não encontrado']);
    $stmt->close();
    exit;
}

$usuario = $result->fetch_assoc();
$stmt->close();

// Verificar se o usuário está ativo (opcional)
if (isset($usuario['ativo']) && $usuario['ativo'] == 0) {
    echo json_encode(['error' => true, 'message' => 'Usuário inativo']);
    exit;
}

// Decodificar JSON para arrays (se não forem nulos)
if (!empty($usuario['disciplinas'])) {
    $usuario['disciplinas'] = json_decode($usuario['disciplinas'], true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        $usuario['disciplinas'] = null;
    }
}
if (!empty($usuario['turmas'])) {
    $usuario['turmas'] = json_decode($usuario['turmas'], true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        $usuario['turmas'] = null;
    }
}

// Remover campos sensíveis (caso existam, como senha)
unset($usuario['senha']); // Garantia extra

// Retornar dados
echo json_encode($usuario);
?>