<?php
// backend/cadastro_api.php
require_once 'conexao.php';

// Permitir apenas requisições POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Método não permitido']);
    exit;
}

// Obter dados JSON da requisição
$data = json_decode(file_get_contents('php://input'), true);
if (json_last_error() !== JSON_ERROR_NONE) {
    echo json_encode(['success' => false, 'message' => 'JSON inválido']);
    exit;
}

// Sanitizar e validar campos obrigatórios
$tipo = trim($data['tipo'] ?? '');
$nome = trim($data['nome'] ?? '');
$documento = trim($data['documento'] ?? '');
$email = trim($data['email'] ?? '');
$senha = $data['senha'] ?? '';
$curso = trim($data['curso'] ?? '');
$ano_modulo = trim($data['ano_modulo'] ?? '');
$turno = trim($data['turno'] ?? '');

// Validar tipo permitido
$tiposPermitidos = ['aluno', 'professor'];
if (!in_array($tipo, $tiposPermitidos)) {
    echo json_encode(['success' => false, 'message' => 'Tipo de usuário inválido']);
    exit;
}

// Verificar campos obrigatórios
if (empty($tipo) || empty($nome) || empty($documento) || empty($email) || empty($senha)) {
    echo json_encode(['success' => false, 'message' => 'Preencha todos os campos obrigatórios']);
    exit;
}

// Validação de senha
if (strlen($senha) < 6) {
    echo json_encode(['success' => false, 'message' => 'A senha deve ter pelo menos 6 caracteres']);
    exit;
}

// Validação de e-mail
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(['success' => false, 'message' => 'E-mail inválido']);
    exit;
}

// Validação de documento (apenas exemplo – pode personalizar)
if (strlen($documento) < 3) {
    echo json_encode(['success' => false, 'message' => 'Documento inválido']);
    exit;
}

// Processar disciplinas e turmas (se enviados e forem arrays)
$disciplinas = null;
$turmas = null;
if (isset($data['disciplinas']) && is_array($data['disciplinas'])) {
    $disciplinas = json_encode(array_values($data['disciplinas']));
}
if (isset($data['turmas']) && is_array($data['turmas'])) {
    $turmas = json_encode(array_values($data['turmas']));
}

try {
    // Verificar se documento ou e-mail já existe
    $checkSql = "SELECT id FROM usuarios WHERE documento = ? OR email = ?";
    $checkStmt = $conn->prepare($checkSql);
    if (!$checkStmt) {
        throw new Exception('Erro ao preparar verificação: ' . $conn->error);
    }
    $checkStmt->bind_param("ss", $documento, $email);
    $checkStmt->execute();
    $checkResult = $checkStmt->get_result();

    if ($checkResult->num_rows > 0) {
        echo json_encode(['success' => false, 'message' => 'Documento ou e-mail já cadastrado']);
        $checkStmt->close();
        exit;
    }
    $checkStmt->close();

    // Criptografar senha
    $senhaHash = password_hash($senha, PASSWORD_DEFAULT);

    // Inserir novo usuário
    $sql = "INSERT INTO usuarios (tipo, nome, documento, email, senha, curso, ano_modulo, turno, disciplinas, turmas) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Erro ao preparar inserção: ' . $conn->error);
    }

    $stmt->bind_param(
        "ssssssssss",
        $tipo,
        $nome,
        $documento,
        $email,
        $senhaHash,
        $curso,
        $ano_modulo,
        $turno,
        $disciplinas,
        $turmas
    );

    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Cadastro realizado com sucesso!']);
    } else {
        throw new Exception('Erro ao executar inserção: ' . $stmt->error);
    }
    $stmt->close();
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>