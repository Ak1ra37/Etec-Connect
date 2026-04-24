<?php
// backend/login_api.php
require_once 'conexao.php';

// Permitir apenas requisições POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Método não permitido']);
    exit;
}

// Obter dados JSON do corpo da requisição
$data = json_decode(file_get_contents('php://input'), true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'JSON inválido']);
    exit;
}

$tipo = trim($data['tipo'] ?? '');
$documento = trim($data['documento'] ?? '');
$senha = $data['senha'] ?? '';

// Validações
if (empty($tipo) || empty($documento) || empty($senha)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Preencha todos os campos']);
    exit;
}

// Tipos permitidos
$tiposPermitidos = ['aluno', 'professor', 'coordenacao'];
if (!in_array($tipo, $tiposPermitidos)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Tipo de usuário inválido']);
    exit;
}

try {
    $sql = "SELECT id, tipo, nome, email, documento, senha, foto_perfil, ativo FROM usuarios WHERE tipo = ? AND documento = ?";
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Erro na preparação da consulta: ' . $conn->error);
    }
    
    $stmt->bind_param("ss", $tipo, $documento);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 0) {
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => 'Usuário não encontrado']);
        $stmt->close();
        exit;
    }
    
    $usuario = $result->fetch_assoc();
    $stmt->close();
    
    // Verificar se o usuário está ativo
    if (isset($usuario['ativo']) && $usuario['ativo'] == 0) {
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => 'Usuário inativo. Contate a coordenação.']);
        exit;
    }
    
    // Verificar senha
    if (!password_verify($senha, $usuario['senha'])) {
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => 'Senha incorreta']);
        exit;
    }
    
    // Atualizar último acesso
    $updateSql = "UPDATE usuarios SET ultimo_acesso = NOW() WHERE id = ?";
    $updateStmt = $conn->prepare($updateSql);
    if ($updateStmt) {
        $updateStmt->bind_param("i", $usuario['id']);
        $updateStmt->execute();
        $updateStmt->close();
    }
    
    // Retornar dados (sem senha)
    echo json_encode([
        'success' => true,
        'id' => $usuario['id'],
        'tipo' => $usuario['tipo'],
        'nome' => $usuario['nome'],
        'email' => $usuario['email'],
        'documento' => $usuario['documento'],
        'foto_perfil' => $usuario['foto_perfil'] ?? 'default-avatar.png'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Erro interno no servidor']);
}
?>