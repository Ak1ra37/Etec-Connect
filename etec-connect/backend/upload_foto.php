<?php
// backend/upload_foto.php
require_once 'conexao.php';

// Permitir apenas POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Método não permitido']);
    exit;
}

// Configurações
$uploadDir = __DIR__ . '/uploads/';
$maxFileSize = 5 * 1024 * 1024; // 5 MB
$allowedExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
$allowedMimeTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

// Criar diretório se não existir
if (!file_exists($uploadDir)) {
    if (!mkdir($uploadDir, 0755, true)) {
        echo json_encode(['success' => false, 'message' => 'Não foi possível criar o diretório de upload']);
        exit;
    }
}

// Validar usuário
$usuario_id = isset($_POST['usuario_id']) ? (int)$_POST['usuario_id'] : 0;
if ($usuario_id <= 0) {
    echo json_encode(['success' => false, 'message' => 'ID de usuário inválido']);
    exit;
}

// Verificar se o usuário existe no banco
$checkSql = "SELECT id FROM usuarios WHERE id = ?";
$checkStmt = $conn->prepare($checkSql);
$checkStmt->bind_param("i", $usuario_id);
$checkStmt->execute();
$checkResult = $checkStmt->get_result();
if ($checkResult->num_rows === 0) {
    echo json_encode(['success' => false, 'message' => 'Usuário não encontrado']);
    $checkStmt->close();
    exit;
}
$checkStmt->close();

// Validar arquivo enviado
if (!isset($_FILES['foto']) || $_FILES['foto']['error'] !== UPLOAD_ERR_OK) {
    $errorMsg = '';
    if (isset($_FILES['foto']['error'])) {
        switch ($_FILES['foto']['error']) {
            case UPLOAD_ERR_INI_SIZE:
            case UPLOAD_ERR_FORM_SIZE:
                $errorMsg = 'Arquivo muito grande. Máximo 5MB.';
                break;
            case UPLOAD_ERR_PARTIAL:
                $errorMsg = 'Upload incompleto.';
                break;
            case UPLOAD_ERR_NO_FILE:
                $errorMsg = 'Nenhum arquivo enviado.';
                break;
            default:
                $errorMsg = 'Erro desconhecido no upload.';
        }
    } else {
        $errorMsg = 'Nenhum arquivo enviado.';
    }
    echo json_encode(['success' => false, 'message' => $errorMsg]);
    exit;
}

$file = $_FILES['foto'];

// Validar tamanho
if ($file['size'] > $maxFileSize) {
    echo json_encode(['success' => false, 'message' => 'Arquivo muito grande. Máximo 5MB.']);
    exit;
}

// Validar extensão
$extensao = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
if (!in_array($extensao, $allowedExtensions)) {
    echo json_encode(['success' => false, 'message' => 'Tipo de arquivo não permitido. Use JPG, PNG, GIF ou WEBP.']);
    exit;
}

// Validar MIME type (segurança extra)
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mimeType = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);
if (!in_array($mimeType, $allowedMimeTypes)) {
    echo json_encode(['success' => false, 'message' => 'Arquivo não é uma imagem válida.']);
    exit;
}

// Gerar nome único (evitar conflitos e injeção)
$nomeArquivo = 'usuario_' . $usuario_id . '_' . time() . '_' . bin2hex(random_bytes(8)) . '.' . $extensao;
$caminhoRelativo = 'uploads/' . $nomeArquivo;
$caminhoAbsoluto = $uploadDir . $nomeArquivo;

// Mover arquivo
if (move_uploaded_file($file['tmp_name'], $caminhoAbsoluto)) {
    // Remover foto antiga se existir (opcional)
    $sqlSel = "SELECT foto_perfil FROM usuarios WHERE id = ?";
    $stmtSel = $conn->prepare($sqlSel);
    $stmtSel->bind_param("i", $usuario_id);
    $stmtSel->execute();
    $resSel = $stmtSel->get_result();
    if ($row = $resSel->fetch_assoc()) {
        $fotoAntiga = $row['foto_perfil'];
        if ($fotoAntiga && $fotoAntiga !== 'default-avatar.png') {
            $caminhoAntigo = $uploadDir . $fotoAntiga;
            if (file_exists($caminhoAntigo)) {
                unlink($caminhoAntigo);
            }
        }
    }
    $stmtSel->close();
    
    // Atualizar banco
    $sql = "UPDATE usuarios SET foto_perfil = ? WHERE id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("si", $nomeArquivo, $usuario_id);
    if ($stmt->execute()) {
        echo json_encode([
            'success' => true,
            'foto_url' => $caminhoRelativo,
            'message' => 'Foto atualizada com sucesso!'
        ]);
    } else {
        // Se falhar no banco, apagar arquivo enviado
        unlink($caminhoAbsoluto);
        echo json_encode(['success' => false, 'message' => 'Erro ao salvar no banco de dados']);
    }
    $stmt->close();
} else {
    echo json_encode(['success' => false, 'message' => 'Erro ao mover o arquivo para o destino']);
}
?>