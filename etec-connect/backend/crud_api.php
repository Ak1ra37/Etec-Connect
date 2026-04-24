<?php
// backend/crud_api.php
require_once 'conexao.php';

// Apenas os métodos permitidos para cada ação serão tratados
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

// Para ações que recebem dados, decodificar JSON
$data = [];
if ($method === 'POST' || $method === 'PUT') {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        $data = [];
    }
}

try {
    switch ($action) {
        // -------------------- USUÁRIOS --------------------
        case 'getUsuarios':
            if ($method !== 'GET') {
                throw new Exception('Método não permitido', 405);
            }
            $tipo = $_GET['tipo'] ?? '';
            $busca = $_GET['busca'] ?? '';
            
            $sql = "SELECT id, tipo, nome, documento, email, curso, ano_modulo, turno, foto_perfil, ativo FROM usuarios WHERE 1=1";
            $params = [];
            $types = "";
            
            if ($tipo && $tipo !== 'todos') {
                $sql .= " AND tipo = ?";
                $params[] = $tipo;
                $types .= "s";
            }
            if ($busca) {
                $sql .= " AND (nome LIKE ? OR documento LIKE ? OR email LIKE ?)";
                $params[] = "%$busca%";
                $params[] = "%$busca%";
                $params[] = "%$busca%";
                $types .= "sss";
            }
            $sql .= " ORDER BY nome";
            
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            if (!empty($params)) {
                $stmt->bind_param($types, ...$params);
            }
            $stmt->execute();
            $result = $stmt->get_result();
            $usuarios = $result->fetch_all(MYSQLI_ASSOC);
            echo json_encode($usuarios);
            $stmt->close();
            break;
            
        case 'salvarUsuario':
            if ($method !== 'POST') {
                throw new Exception('Método não permitido', 405);
            }
            $id = $data['id'] ?? null;
            $tipo = $data['tipo'] ?? 'aluno';
            $nome = $data['nome'] ?? '';
            $documento = $data['documento'] ?? '';
            $email = $data['email'] ?? '';
            $senha = $data['senha'] ?? '';
            $curso = $data['curso'] ?? '';
            $ano_modulo = $data['ano_modulo'] ?? '';
            
            if (!$nome || !$documento || !$email) {
                echo json_encode(['success' => false, 'message' => 'Preencha os campos obrigatórios']);
                break;
            }
            
            if ($id) {
                // Atualização
                if (!empty($senha)) {
                    $senhaHash = password_hash($senha, PASSWORD_DEFAULT);
                    $sql = "UPDATE usuarios SET tipo=?, nome=?, documento=?, email=?, senha=?, curso=?, ano_modulo=? WHERE id=?";
                    $stmt = $conn->prepare($sql);
                    if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
                    $stmt->bind_param("sssssssi", $tipo, $nome, $documento, $email, $senhaHash, $curso, $ano_modulo, $id);
                } else {
                    $sql = "UPDATE usuarios SET tipo=?, nome=?, documento=?, email=?, curso=?, ano_modulo=? WHERE id=?";
                    $stmt = $conn->prepare($sql);
                    if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
                    $stmt->bind_param("ssssssi", $tipo, $nome, $documento, $email, $curso, $ano_modulo, $id);
                }
            } else {
                // Inserção
                $senhaHash = password_hash($senha ?: '123456', PASSWORD_DEFAULT);
                $sql = "INSERT INTO usuarios (tipo, nome, documento, email, senha, curso, ano_modulo) VALUES (?, ?, ?, ?, ?, ?, ?)";
                $stmt = $conn->prepare($sql);
                if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
                $stmt->bind_param("sssssss", $tipo, $nome, $documento, $email, $senhaHash, $curso, $ano_modulo);
            }
            
            $success = $stmt->execute();
            echo json_encode(['success' => $success]);
            $stmt->close();
            break;
            
        // -------------------- AVISOS --------------------
        case 'getAvisos':
            if ($method !== 'GET') throw new Exception('Método não permitido', 405);
            $sql = "SELECT * FROM avisos ORDER BY data DESC";
            $result = $conn->query($sql);
            echo json_encode($result->fetch_all(MYSQLI_ASSOC));
            break;
            
        case 'addAviso':
            if ($method !== 'POST') throw new Exception('Método não permitido', 405);
            $titulo = $data['titulo'] ?? '';
            $conteudo = $data['conteudo'] ?? '';
            $importancia = $data['importancia'] ?? 'Normal';
            $destino = $data['destino'] ?? 'Todos';
            
            if (!$titulo || !$conteudo) {
                echo json_encode(['success' => false, 'message' => 'Preencha título e conteúdo']);
                break;
            }
            
            $sql = "INSERT INTO avisos (titulo, conteudo, importancia, destino) VALUES (?, ?, ?, ?)";
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            $stmt->bind_param("ssss", $titulo, $conteudo, $importancia, $destino);
            echo json_encode(['success' => $stmt->execute()]);
            $stmt->close();
            break;
            
        case 'excluirAviso':
            if ($method !== 'POST') throw new Exception('Método não permitido', 405);
            $id = $data['id'] ?? 0;
            $sql = "DELETE FROM avisos WHERE id = ?";
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            $stmt->bind_param("i", $id);
            echo json_encode(['success' => $stmt->execute()]);
            $stmt->close();
            break;
            
        // -------------------- EVENTOS --------------------
        case 'getEventos':
            if ($method !== 'GET') throw new Exception('Método não permitido', 405);
            $sql = "SELECT * FROM eventos ORDER BY data ASC";
            $result = $conn->query($sql);
            echo json_encode($result->fetch_all(MYSQLI_ASSOC));
            break;
            
        case 'addEvento':
            if ($method !== 'POST') throw new Exception('Método não permitido', 405);
            $titulo = $data['titulo'] ?? '';
            $dataEvento = $data['data'] ?? '';
            $hora = $data['hora'] ?? '';
            $local = $data['local'] ?? '';
            $descricao = $data['descricao'] ?? '';
            $publico = $data['publico'] ?? 'Todos';
            
            if (!$titulo || !$dataEvento) {
                echo json_encode(['success' => false, 'message' => 'Preencha título e data']);
                break;
            }
            
            $sql = "INSERT INTO eventos (titulo, data, hora, local, descricao, publico) VALUES (?, ?, ?, ?, ?, ?)";
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            $stmt->bind_param("ssssss", $titulo, $dataEvento, $hora, $local, $descricao, $publico);
            echo json_encode(['success' => $stmt->execute()]);
            $stmt->close();
            break;
            
        // -------------------- SOLICITAÇÕES --------------------
        case 'getSolicitacoes':
            if ($method !== 'GET') throw new Exception('Método não permitido', 405);
            $sql = "SELECT * FROM solicitacoes ORDER BY data DESC";
            $result = $conn->query($sql);
            echo json_encode($result->fetch_all(MYSQLI_ASSOC));
            break;
            
        case 'addSolicitacao':
            if ($method !== 'POST') throw new Exception('Método não permitido', 405);
            $aluno = $data['aluno'] ?? '';
            $tipo = $data['tipo'] ?? '';
            $detalhes = $data['detalhes'] ?? '';
            
            if (!$aluno || !$tipo || !$detalhes) {
                echo json_encode(['success' => false, 'message' => 'Preencha todos os campos']);
                break;
            }
            
            $sql = "INSERT INTO solicitacoes (aluno, tipo, detalhes, status) VALUES (?, ?, ?, 'pendente')";
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            $stmt->bind_param("sss", $aluno, $tipo, $detalhes);
            echo json_encode(['success' => $stmt->execute()]);
            $stmt->close();
            break;
            
        case 'updateSolicitacao':
            if ($method !== 'POST') throw new Exception('Método não permitido', 405);
            $id = $data['id'] ?? 0;
            $status = $data['status'] ?? '';
            
            $sql = "UPDATE solicitacoes SET status = ?, data_resposta = NOW() WHERE id = ?";
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            $stmt->bind_param("si", $status, $id);
            echo json_encode(['success' => $stmt->execute()]);
            $stmt->close();
            break;
            
        // -------------------- HORÁRIOS (corrigido para prepared statements) --------------------
        case 'getHorarios':
            if ($method !== 'GET') throw new Exception('Método não permitido', 405);
            $turma = $_GET['turma'] ?? '';
            $sql = "SELECT * FROM horarios WHERE 1=1";
            $params = [];
            $types = "";
            if ($turma) {
                $sql .= " AND turma = ?";
                $params[] = $turma;
                $types .= "s";
            }
            $sql .= " ORDER BY FIELD(dia, 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'), horario";
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            if (!empty($params)) {
                $stmt->bind_param($types, ...$params);
            }
            $stmt->execute();
            $result = $stmt->get_result();
            echo json_encode($result->fetch_all(MYSQLI_ASSOC));
            $stmt->close();
            break;
            
        case 'addHorario':
            if ($method !== 'POST') throw new Exception('Método não permitido', 405);
            $turma = $data['turma'] ?? '';
            $dia = $data['dia'] ?? '';
            $horario = $data['horario'] ?? '';
            $disciplina = $data['disciplina'] ?? '';
            $professor = $data['professor'] ?? '';
            $sala = $data['sala'] ?? '';
            
            if (!$disciplina || !$sala) {
                echo json_encode(['success' => false, 'message' => 'Preencha disciplina e sala']);
                break;
            }
            
            $sql = "INSERT INTO horarios (turma, dia, horario, disciplina, professor, sala) VALUES (?, ?, ?, ?, ?, ?)";
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            $stmt->bind_param("ssssss", $turma, $dia, $horario, $disciplina, $professor, $sala);
            echo json_encode(['success' => $stmt->execute()]);
            $stmt->close();
            break;
            
        case 'updateHorario':
            if ($method !== 'POST') throw new Exception('Método não permitido', 405);
            $id = $data['id'] ?? 0;
            $turma = $data['turma'] ?? '';
            $dia = $data['dia'] ?? '';
            $horario = $data['horario'] ?? '';
            $disciplina = $data['disciplina'] ?? '';
            $professor = $data['professor'] ?? '';
            $sala = $data['sala'] ?? '';
            
            $sql = "UPDATE horarios SET turma=?, dia=?, horario=?, disciplina=?, professor=?, sala=? WHERE id=?";
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            $stmt->bind_param("ssssssi", $turma, $dia, $horario, $disciplina, $professor, $sala, $id);
            echo json_encode(['success' => $stmt->execute()]);
            $stmt->close();
            break;
            
        case 'deleteHorario':
            if ($method !== 'POST') throw new Exception('Método não permitido', 405);
            $id = $data['id'] ?? 0;
            $sql = "DELETE FROM horarios WHERE id = ?";
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            $stmt->bind_param("i", $id);
            echo json_encode(['success' => $stmt->execute()]);
            $stmt->close();
            break;
            
        // -------------------- MENÇÕES (corrigido injeção) --------------------
        case 'getMencoes':
            if ($method !== 'GET') throw new Exception('Método não permitido', 405);
            $aluno_id = isset($_GET['aluno_id']) ? (int)$_GET['aluno_id'] : 0;
            $professor_id = isset($_GET['professor_id']) ? (int)$_GET['professor_id'] : 0;
            
            $sql = "SELECT * FROM mencoes WHERE 1=1";
            $params = [];
            $types = "";
            if ($aluno_id) {
                $sql .= " AND aluno_id = ?";
                $params[] = $aluno_id;
                $types .= "i";
            }
            if ($professor_id) {
                $sql .= " AND professor_id = ?";
                $params[] = $professor_id;
                $types .= "i";
            }
            $sql .= " ORDER BY data DESC";
            
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            if (!empty($params)) {
                $stmt->bind_param($types, ...$params);
            }
            $stmt->execute();
            $result = $stmt->get_result();
            echo json_encode($result->fetch_all(MYSQLI_ASSOC));
            $stmt->close();
            break;
            
        case 'addMencao':
            if ($method !== 'POST') throw new Exception('Método não permitido', 405);
            $aluno_id = (int)($data['aluno_id'] ?? 0);
            $aluno_nome = $data['aluno_nome'] ?? '';
            $disciplina = $data['disciplina'] ?? '';
            $mencao = $data['mencao'] ?? '';
            $turma = $data['turma'] ?? '';
            $professor_id = (int)($data['professor_id'] ?? 0);
            $professor_nome = $data['professor_nome'] ?? '';
            $bimestre = (int)($data['bimestre'] ?? 1);
            
            if (!$aluno_id || !$disciplina || !$mencao) {
                echo json_encode(['success' => false, 'message' => 'Dados insuficientes']);
                break;
            }
            
            $sql = "INSERT INTO mencoes (aluno_id, aluno_nome, disciplina, mencao, turma, professor_id, professor_nome, bimestre) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            $stmt->bind_param("issssisi", $aluno_id, $aluno_nome, $disciplina, $mencao, $turma, $professor_id, $professor_nome, $bimestre);
            echo json_encode(['success' => $stmt->execute()]);
            $stmt->close();
            break;
            
        // -------------------- CHAMADA --------------------
        case 'getAlunosPorTurma':
            if ($method !== 'GET') throw new Exception('Método não permitido', 405);
            $turma = $_GET['turma'] ?? '';
            if (!$turma) {
                echo json_encode([]);
                break;
            }
            $sql = "SELECT id, nome FROM usuarios WHERE tipo = 'aluno' AND turmas LIKE ?";
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            $like = "%$turma%";
            $stmt->bind_param("s", $like);
            $stmt->execute();
            $result = $stmt->get_result();
            echo json_encode($result->fetch_all(MYSQLI_ASSOC));
            $stmt->close();
            break;
            
        case 'getChamada':
            if ($method !== 'GET') throw new Exception('Método não permitido', 405);
            $disciplina = $_GET['disciplina'] ?? '';
            $turma = $_GET['turma'] ?? '';
            $data = $_GET['data'] ?? '';
            $professor_id = (int)($_GET['professor_id'] ?? 0);
            
            $sql = "SELECT * FROM chamada WHERE disciplina = ? AND turma = ? AND data = ? AND professor_id = ?";
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            $stmt->bind_param("sssi", $disciplina, $turma, $data, $professor_id);
            $stmt->execute();
            $result = $stmt->get_result();
            $chamada = [];
            while ($row = $result->fetch_assoc()) {
                $chamada[$row['aluno_id']] = $row['presente'];
            }
            echo json_encode($chamada);
            $stmt->close();
            break;
            
        case 'salvarChamada':
            if ($method !== 'POST') throw new Exception('Método não permitido', 405);
            $disciplina = $data['disciplina'] ?? '';
            $turma = $data['turma'] ?? '';
            $dataChamada = $data['data'] ?? '';
            $professor_id = (int)($data['professor_id'] ?? 0);
            $professor_nome = $data['professor_nome'] ?? '';
            $presentes = $data['presentes'] ?? [];
            $alunos = $data['alunos'] ?? [];
            
            if (!$disciplina || !$turma || !$dataChamada || !$professor_id) {
                echo json_encode(['success' => false, 'message' => 'Dados insuficientes']);
                break;
            }
            
            // Deletar chamada existente
            $sqlDelete = "DELETE FROM chamada WHERE disciplina = ? AND turma = ? AND data = ? AND professor_id = ?";
            $stmtDel = $conn->prepare($sqlDelete);
            if (!$stmtDel) throw new Exception("Erro na preparação: " . $conn->error);
            $stmtDel->bind_param("sssi", $disciplina, $turma, $dataChamada, $professor_id);
            $stmtDel->execute();
            $stmtDel->close();
            
            // Inserir novas
            $sqlInsert = "INSERT INTO chamada (aluno_id, aluno_nome, turma, disciplina, professor_id, professor_nome, data, presente) 
                          VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
            $stmtIns = $conn->prepare($sqlInsert);
            if (!$stmtIns) throw new Exception("Erro na preparação: " . $conn->error);
            
            foreach ($alunos as $aluno) {
                $aluno_id = $aluno['id'];
                $aluno_nome = $aluno['nome'];
                $presente = isset($presentes[$aluno_id]) ? 1 : 0;
                $stmtIns->bind_param("isssisss", $aluno_id, $aluno_nome, $turma, $disciplina, $professor_id, $professor_nome, $dataChamada, $presente);
                $stmtIns->execute();
            }
            $stmtIns->close();
            echo json_encode(['success' => true]);
            break;
            
        // -------------------- OCORRÊNCIAS --------------------
        case 'getOcorrencias':
            if ($method !== 'GET') throw new Exception('Método não permitido', 405);
            $professor_id = (int)($_GET['professor_id'] ?? 0);
            $sql = "SELECT * FROM ocorrencias";
            if ($professor_id) {
                $sql .= " WHERE professor_id = ?";
                $stmt = $conn->prepare($sql);
                $stmt->bind_param("i", $professor_id);
            } else {
                $stmt = $conn->prepare($sql);
            }
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            if ($professor_id) $stmt->bind_param("i", $professor_id);
            $stmt->execute();
            $result = $stmt->get_result();
            echo json_encode($result->fetch_all(MYSQLI_ASSOC));
            $stmt->close();
            break;
            
        case 'addOcorrencia':
            if ($method !== 'POST') throw new Exception('Método não permitido', 405);
            $aluno_id = (int)($data['aluno_id'] ?? 0);
            $aluno_nome = $data['aluno_nome'] ?? '';
            $turma = $data['turma'] ?? '';
            $disciplina = $data['disciplina'] ?? '';
            $professor_id = (int)($data['professor_id'] ?? 0);
            $professor_nome = $data['professor_nome'] ?? '';
            $tipo = $data['tipo'] ?? '';
            $descricao = $data['descricao'] ?? '';
            
            if (!$aluno_id || !$descricao) {
                echo json_encode(['success' => false, 'message' => 'Dados insuficientes']);
                break;
            }
            
            $sql = "INSERT INTO ocorrencias (aluno_id, aluno_nome, turma, disciplina, professor_id, professor_nome, tipo, descricao) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            $stmt->bind_param("isssisss", $aluno_id, $aluno_nome, $turma, $disciplina, $professor_id, $professor_nome, $tipo, $descricao);
            echo json_encode(['success' => $stmt->execute()]);
            $stmt->close();
            break;
            
        // -------------------- MENSAGENS --------------------
        case 'getMensagens':
            if ($method !== 'GET') throw new Exception('Método não permitido', 405);
            $destinatario_tipo = $_GET['destinatario_tipo'] ?? '';
            $destinatario_id = (int)($_GET['destinatario_id'] ?? 0);
            $remetente_id = (int)($_GET['remetente_id'] ?? 0);
            
            $sql = "SELECT m.*, u.nome as remetente_nome, u.tipo as remetente_tipo 
                    FROM mensagens m
                    JOIN usuarios u ON m.remetente_id = u.id
                    WHERE 1=1";
            $params = [];
            $types = "";
            if ($destinatario_tipo) {
                if ($destinatario_tipo === 'geral') {
                    $sql .= " AND (m.destinatario_tipo = 'geral' OR m.destinatario_tipo IS NULL)";
                } else {
                    $sql .= " AND (m.destinatario_tipo = ? OR m.remetente_tipo = ?)";
                    $params[] = $destinatario_tipo;
                    $params[] = $destinatario_tipo;
                    $types .= "ss";
                }
            }
            if ($destinatario_id) {
                $sql .= " AND (m.destinatario_id = ? OR m.remetente_id = ?)";
                $params[] = $destinatario_id;
                $params[] = $remetente_id;
                $types .= "ii";
            }
            $sql .= " ORDER BY m.data ASC LIMIT 200";
            
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            if (!empty($params)) {
                $stmt->bind_param($types, ...$params);
            }
            $stmt->execute();
            $result = $stmt->get_result();
            echo json_encode($result->fetch_all(MYSQLI_ASSOC));
            $stmt->close();
            break;
            
        case 'addMensagem':
            if ($method !== 'POST') throw new Exception('Método não permitido', 405);
            $remetente_id = (int)($data['remetente_id'] ?? 0);
            $remetente_tipo = $data['remetente_tipo'] ?? '';
            $destinatario_tipo = $data['destinatario_tipo'] ?? 'geral';
            $destinatario_id = isset($data['destinatario_id']) ? (int)$data['destinatario_id'] : null;
            $mensagem = $data['mensagem'] ?? '';
            
            if (!$mensagem) {
                echo json_encode(['success' => false, 'message' => 'Mensagem vazia']);
                break;
            }
            
            $sql = "INSERT INTO mensagens (remetente_id, remetente_tipo, destinatario_tipo, destinatario_id, mensagem) 
                    VALUES (?, ?, ?, ?, ?)";
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            $stmt->bind_param("issis", $remetente_id, $remetente_tipo, $destinatario_tipo, $destinatario_id, $mensagem);
            $success = $stmt->execute();
            echo json_encode(['success' => $success, 'id' => $stmt->insert_id]);
            $stmt->close();
            break;
            
        // -------------------- PERFIL --------------------
        case 'atualizarPerfil':
            if ($method !== 'POST') throw new Exception('Método não permitido', 405);
            $id = (int)($data['usuario_id'] ?? 0);
            $campo = $data['campo'] ?? '';
            $valor = $data['valor'] ?? '';
            
            $camposPermitidos = ['nome', 'email'];
            if (!in_array($campo, $camposPermitidos)) {
                echo json_encode(['success' => false, 'message' => 'Campo inválido']);
                break;
            }
            
            $sql = "UPDATE usuarios SET $campo = ? WHERE id = ?";
            $stmt = $conn->prepare($sql);
            if (!$stmt) throw new Exception("Erro na preparação: " . $conn->error);
            $stmt->bind_param("si", $valor, $id);
            echo json_encode(['success' => $stmt->execute()]);
            $stmt->close();
            break;
            
        case 'alterarSenha':
            if ($method !== 'POST') throw new Exception('Método não permitido', 405);
            $id = (int)($data['usuario_id'] ?? 0);
            $senhaAtual = $data['senha_atual'] ?? '';
            $novaSenha = $data['nova_senha'] ?? '';
            
            $sql = "SELECT senha FROM usuarios WHERE id = ?";
            $stmt = $conn->prepare($sql);
            $stmt->bind_param("i", $id);
            $stmt->execute();
            $result = $stmt->get_result();
            $usuario = $result->fetch_assoc();
            $stmt->close();
            
            if (!$usuario || !password_verify($senhaAtual, $usuario['senha'])) {
                echo json_encode(['success' => false, 'message' => 'Senha atual incorreta']);
                break;
            }
            
            $novaSenhaHash = password_hash($novaSenha, PASSWORD_DEFAULT);
            $sql = "UPDATE usuarios SET senha = ? WHERE id = ?";
            $stmt = $conn->prepare($sql);
            $stmt->bind_param("si", $novaSenhaHash, $id);
            echo json_encode(['success' => $stmt->execute()]);
            $stmt->close();
            break;
            
        // -------------------- RELATÓRIOS --------------------
        case 'getRelatorioUsuarios':
            if ($method !== 'GET') throw new Exception('Método não permitido', 405);
            $sql = "SELECT tipo, COUNT(*) as total FROM usuarios GROUP BY tipo";
            $result = $conn->query($sql);
            echo json_encode($result->fetch_all(MYSQLI_ASSOC));
            break;
            
        case 'getRelatorioMencoes':
            if ($method !== 'GET') throw new Exception('Método não permitido', 405);
            $sql = "SELECT disciplina, mencao, COUNT(*) as total FROM mencoes GROUP BY disciplina, mencao";
            $result = $conn->query($sql);
            echo json_encode($result->fetch_all(MYSQLI_ASSOC));
            break;
            
        default:
            http_response_code(400);
            echo json_encode(['error' => 'Ação não encontrada']);
            break;
    }
} catch (Exception $e) {
    http_response_code($e->getCode() ?: 500);
    echo json_encode(['error' => $e->getMessage()]);
}
?>