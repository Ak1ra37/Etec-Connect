// =============================================
// ETEC CONNECT - SCRIPT ÚNICO E CORRIGIDO
// (prioriza API backend, com fallback localStorage)
// =============================================

const API_BASE = 'backend/';  // ajuste se necessário

// ==================== UTILITÁRIOS ====================
function mostrarToast(mensagem, tipo = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${tipo}`;
    toast.innerHTML = `<i class="fas ${tipo === 'success' ? 'fa-check-circle' : tipo === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i> ${mensagem}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function mostrarLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) overlay.style.display = show ? 'flex' : 'none';
}

// ==================== REQUISIÇÕES API ====================
async function apiRequest(endpoint, method = 'GET', data = null) {
    const url = `${API_BASE}${endpoint}`;
    const options = { method, headers: { 'Content-Type': 'application/json' } };
    if (data) options.body = JSON.stringify(data);
    try {
        mostrarLoading(true);
        const response = await fetch(url, options);
        const result = await response.json();
        mostrarLoading(false);
        return result;
    } catch (error) {
        mostrarLoading(false);
        console.error(error);
        return { success: false, message: 'Erro de conexão' };
    }
}

// ==================== FALLBACK LOCALSTORAGE ====================
function initLocalStorageData() {
    if (!localStorage.getItem('usuarios')) {
        localStorage.setItem('usuarios', JSON.stringify([
            { id: 1, tipo: "coordenacao", nome: "Coordenador Admin", documento: "coord123", senha: "123456", email: "coord@etec.com" },
            { id: 2, tipo: "professor", nome: "Professor Carlos", documento: "prof123", senha: "123456", email: "prof@etec.com", disciplinas: ["Programação Web"], turmas: ["DS-2M"] },
            { id: 3, tipo: "aluno", nome: "João Aluno", documento: "aluno123", senha: "123456", email: "aluno@etec.com", curso: "DS", ano_modulo: "2º Módulo", turno: "Manhã" }
        ]));
    }
    if (!localStorage.getItem('avisos')) localStorage.setItem('avisos', JSON.stringify([]));
    if (!localStorage.getItem('eventos')) localStorage.setItem('eventos', JSON.stringify([]));
    if (!localStorage.getItem('horarios')) localStorage.setItem('horarios', JSON.stringify([]));
    if (!localStorage.getItem('solicitacoes')) localStorage.setItem('solicitacoes', JSON.stringify([]));
    if (!localStorage.getItem('mencoes')) localStorage.setItem('mencoes', JSON.stringify([]));
    if (!localStorage.getItem('chats')) localStorage.setItem('chats', JSON.stringify([]));
    if (!localStorage.getItem('ocorrencias')) localStorage.setItem('ocorrencias', JSON.stringify([]));
}

// ==================== LOGIN / CADASTRO (API) ====================
async function login() {
    const tipo = document.getElementById('tipoLogin')?.value;
    const documento = document.getElementById('docLogin')?.value.trim();
    const senha = document.getElementById('senhaLogin')?.value.trim();
    if (!tipo || !documento || !senha) return mostrarToast('Preencha todos os campos!', 'error');

    // Tenta API primeiro
    const result = await apiRequest('login_api.php', 'POST', { tipo, documento, senha });
    if (result.success) {
        _salvarSessao(result);
        const redirects = { aluno: 'aluno.html', professor: 'professor.html', coordenacao: 'coordenacao.html' };
        window.location.href = redirects[result.tipo];
        return;
    }

    // Fallback: busca no localStorage
    const usuarios = JSON.parse(localStorage.getItem('usuarios') || '[]');
    const usuario = usuarios.find(u => u.tipo === tipo && u.documento === documento && u.senha === senha);
    if (usuario) {
        _salvarSessao(usuario);
        const redirects = { aluno: 'aluno.html', professor: 'professor.html', coordenacao: 'coordenacao.html' };
        window.location.href = redirects[usuario.tipo];
    } else {
        mostrarToast('Documento, senha ou tipo incorretos', 'error');
    }
}

function _salvarSessao(u) {
    localStorage.setItem('usuarioLogado', u.tipo);
    localStorage.setItem('nomeUsuario', u.nome);
    localStorage.setItem('emailUsuario', u.email || '');
    localStorage.setItem('tipoUsuario', u.tipo);
    localStorage.setItem('docUsuario', u.documento);
    localStorage.setItem('usuarioId', u.id || '');
    localStorage.setItem('foto_perfil', u.foto_perfil || '');
}

async function cadastrar() {
    const tipo = document.getElementById('tipoCadastro')?.value;
    const nome = document.getElementById('nomeCadastro')?.value.trim();
    const documento = document.getElementById('docCadastro')?.value.trim();
    const email = document.getElementById('emailCadastro')?.value.trim();
    const senha = document.getElementById('senhaCadastro')?.value;

    if (!tipo || !nome || !documento || !email || !senha)
        return mostrarToast('Preencha todos os campos obrigatórios!', 'error');
    if (senha.length < 6)
        return mostrarToast('A senha deve ter no mínimo 6 caracteres', 'error');

    // Dados extras por tipo
    let extras = {};
    if (tipo === 'aluno') {
        const curso = document.getElementById('cursoCadastro')?.value;
        const ano_modulo = document.getElementById('anoCadastro')?.value;
        const turno = document.getElementById('turnoCadastro')?.value;
        if (!curso || !ano_modulo || !turno)
            return mostrarToast('Preencha curso, módulo e turno', 'error');
        extras = { curso, ano_modulo, turno };
    } else if (tipo === 'professor') {
        const disciplinasSelect = document.getElementById('disciplinasCadastro');
        const turmasSelect = document.getElementById('turmasCadastro');
        const disciplinas = disciplinasSelect
            ? Array.from(disciplinasSelect.selectedOptions).map(o => o.value)
            : [];
        const turmas = turmasSelect
            ? Array.from(turmasSelect.selectedOptions).map(o => o.value)
            : [];
        if (!disciplinas.length)
            return mostrarToast('Selecione ao menos uma disciplina', 'error');
        extras = { disciplinas, turmas };
    }

    const novoUsuario = { tipo, nome, documento, email, senha, ...extras };

    // Tenta API primeiro
    const result = await apiRequest('cadastro_api.php', 'POST', novoUsuario);
    if (result.success) {
        mostrarToast('Cadastro realizado com sucesso! Faça login.', 'success');
        window.mostrarAba('login');
        return;
    }

    // Fallback: salva no localStorage
    let usuarios = JSON.parse(localStorage.getItem('usuarios') || '[]');
    const jaExiste = usuarios.find(u => u.documento === documento);
    if (jaExiste)
        return mostrarToast('Documento já cadastrado!', 'error');

    novoUsuario.id = Date.now();
    usuarios.push(novoUsuario);
    localStorage.setItem('usuarios', JSON.stringify(usuarios));
    mostrarToast('Cadastro realizado! Faça login.', 'success');
    window.mostrarAba('login');
}
window.cadastrar = cadastrar;
window.login = login;

 

// ==================== FUNÇÕES DE UI (TODAS GLOBAIS) ====================
window.mostrarAba = function(aba) {
    const abaLogin = document.getElementById('abaLogin');
    const abaCadastro = document.getElementById('abaCadastro');
    const tabs = document.querySelectorAll('.tab-btn');
    if (!abaLogin || !abaCadastro) return;
    tabs.forEach(t => t.classList.remove('active'));
    if (aba === 'login') {
        abaLogin.style.display = 'block';
        abaCadastro.style.display = 'none';
        if (tabs[0]) tabs[0].classList.add('active');
    } else if (aba === 'cadastro') {
        abaLogin.style.display = 'none';
        abaCadastro.style.display = 'block';
        if (tabs[1]) tabs[1].classList.add('active');
    }
};

window.toggleCamposCadastro = function() {
    const tipo = document.getElementById('tipoCadastro')?.value;
    const alunoDiv = document.getElementById('camposAluno');
    const profDiv = document.getElementById('camposProfessor');
    if (alunoDiv) alunoDiv.style.display = tipo === 'aluno' ? 'block' : 'none';
    if (profDiv) profDiv.style.display = tipo === 'professor' ? 'block' : 'none';
};

window.abrirMenu = function() { document.getElementById('sidebar')?.classList.toggle('active'); };
window.verificarAcesso = function(tipo) {
    if (localStorage.getItem('usuarioLogado') !== tipo) { window.location.href = 'index.html'; return false; }
    return true;
};
window.sair = function() { localStorage.clear(); window.location.href = 'index.html'; };

// ==================== CARREGAMENTO DE DADOS (API com fallback localStorage) ====================
async function getData(endpoint, storageKey) {
    const res = await apiRequest(endpoint);
    if (res && !res.error) return res;
    return JSON.parse(localStorage.getItem(storageKey) || '[]');
}
async function carregarAvisos() {
    let avisos = await getData('crud_api.php?action=getAvisos', 'avisos');
    const container = document.getElementById('listaAvisos');
    if (!container) return;
    if (!avisos.length) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-bullhorn"></i><p>Nenhum aviso</p></div>';
        return;
    }
    container.innerHTML = avisos.map(a => `<div class="aviso-item"><h4>📢 ${a.titulo}</h4><p>${a.conteudo}</p><small>${a.data}</small></div>`).join('');
    document.getElementById('qtdAvisos') && (document.getElementById('qtdAvisos').innerText = avisos.length);
}
async function carregarEventos() {
    let eventos = await getData('crud_api.php?action=getEventos', 'eventos');
    const container = document.getElementById('listaEventos');
    if (!container) return;
    if (!eventos.length) { container.innerHTML = '<div class="empty-state"><i class="fas fa-calendar"></i><p>Nenhum evento</p></div>'; return; }
    const hoje = new Date().toISOString().slice(0,10);
    const futuros = eventos.filter(e => e.data >= hoje).sort((a,b)=>a.data.localeCompare(b.data));
    container.innerHTML = futuros.map(e => `<div class="evento-item"><h4>🎉 ${e.titulo}</h4><p>${e.data} ${e.hora ? `às ${e.hora}` : ''}</p><p>${e.descricao}</p></div>`).join('');
}
async function carregarHorarios() {
    let horarios = await getData('crud_api.php?action=getHorarios', 'horarios');
    const container = document.getElementById('gradeHorarios');
    if (!container) return;
    if (!horarios.length) { container.innerHTML = '<div class="empty-state"><i class="fas fa-calendar-alt"></i><p>Nenhum horário</p></div>'; return; }
    const dias = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'];
    let html = `<table><thead><tr><th>Horário</th>${dias.map(d=>`<th>${d}</th>`).join('')}</table></thead><tbody>`;
    const periodos = ['07:30-08:20','08:20-09:10','09:30-10:20','10:20-11:10','11:10-12:00'];
    periodos.forEach(h => {
        html += `<tr><td><strong>${h}</strong></td>`;
        dias.forEach(dia => {
            const aula = horarios.find(hh => hh.dia === dia && hh.horario === h);
            html += `<td>${aula ? `${aula.disciplina}<br><small>${aula.professor}<br>Sala: ${aula.sala}</small>` : '-'}</td>`;
        });
        html += `</tr>`;
    });
    html += `</tbody></tr>`;
    container.innerHTML = html;
}
async function carregarSolicitacoesAluno() {
    let solicitacoes = await getData('crud_api.php?action=getSolicitacoes', 'solicitacoes');
    const nome = localStorage.getItem('nomeUsuario');
    const minhas = solicitacoes.filter(s => s.aluno === nome || s.aluno_nome === nome);
    const container = document.getElementById('minhasSolicitacoes');
    if (!container) return;
    if (!minhas.length) { container.innerHTML = '<div class="empty-state"><i class="fas fa-file-alt"></i><p>Nenhuma solicitação</p></div>'; return; }
    const statusTexto = { pendente:'⏳ Pendente', aprovado:'✅ Aprovado', recusado:'❌ Recusado' };
    container.innerHTML = minhas.map(s => `<div class="solicitacao-item" data-status="${s.status}"><strong>${s.tipo}</strong> <span class="status ${s.status}">${statusTexto[s.status]}</span><p>${s.detalhes}</p><small>${s.data}</small></div>`).join('');
}
function filtrarSolicitacoes(filtro) {
    const tabs = document.querySelectorAll('.status-tab');
    tabs.forEach(t => t.classList.remove('active'));
    if (event && event.target) event.target.classList.add('active');
    const container = document.getElementById('minhasSolicitacoes');
    if (!container) return;
    const items = container.querySelectorAll('.solicitacao-item');
    items.forEach(item => {
        const statusSpan = item.querySelector('.status');
        const status = statusSpan ? statusSpan.innerText.toLowerCase() : '';
        if (filtro === 'todas') item.style.display = 'block';
        else if (filtro === 'pendente' && (status.includes('pendente') || status.includes('⏳'))) item.style.display = 'block';
        else if (filtro === 'aprovado' && status.includes('aprovado')) item.style.display = 'block';
        else if (filtro === 'recusado' && status.includes('recusado')) item.style.display = 'block';
        else item.style.display = 'none';
    });
}
async function carregarNotas() {
    const nome = localStorage.getItem('nomeUsuario');
    let mencoes = await apiRequest(`crud_api.php?action=getMencoes&aluno=${encodeURIComponent(nome)}`);
    if (!mencoes || mencoes.error) mencoes = JSON.parse(localStorage.getItem('mencoes') || '[]').filter(m => m.aluno === nome || m.aluno_nome === nome);
    const container = document.getElementById('listaNotas');
    if (!container) return;
    if (!mencoes.length) { container.innerHTML = '<div class="empty-state"><i class="fas fa-star"></i><p>Nenhuma nota</p></div>'; return; }
    const cores = { MB:'#28a745', B:'#17a2b8', R:'#ffc107', I:'#dc3545' };
    container.innerHTML = mencoes.map(m => `<div class="aviso-card"><div><h4>${m.disciplina}</h4><span style="background:${cores[m.mencao]};color:white;padding:4px 12px;border-radius:20px">${m.mencao}</span></div><p>Professor: ${m.professor || m.professor_nome}</p><small>${m.data}</small></div>`).join('');
}
async function enviarSolicitacao() {
    const tipo = document.getElementById('tipoSolicitacao')?.value;
    const detalhes = document.getElementById('detalhesSolicitacao')?.value.trim();
    const nome = localStorage.getItem('nomeUsuario');
    if (!tipo || !detalhes) return mostrarToast('Preencha todos os campos', 'error');
    const result = await apiRequest('crud_api.php?action=addSolicitacao', 'POST', { aluno: nome, tipo, detalhes });
    if (result.success) {
        mostrarToast('Solicitação enviada!', 'success');
        document.getElementById('detalhesSolicitacao').value = '';
        await carregarSolicitacoesAluno();
    } else {
        let solicitacoes = JSON.parse(localStorage.getItem('solicitacoes') || '[]');
        solicitacoes.push({ id: Date.now(), aluno: nome, tipo, detalhes, status: 'pendente', data: new Date().toLocaleString() });
        localStorage.setItem('solicitacoes', JSON.stringify(solicitacoes));
        mostrarToast('Solicitação enviada (apenas local)', 'success');
        await carregarSolicitacoesAluno();
    }
}

// ==================== FILTRAR HORÁRIOS POR DIA ====================
window.filtrarDia = function(dia) {
    const botoes = document.querySelectorAll('.dia-btn');
    botoes.forEach(btn => btn.classList.remove('active'));
    if (event && event.target) event.target.classList.add('active');
    const container = document.getElementById('gradeHorarios');
    if (!container) return;
    const linhas = container.querySelectorAll('tbody tr');
    if (dia === 'todos') {
        linhas.forEach(linha => linha.style.display = '');
        return;
    }
    const mapaDia = { 'segunda':'Segunda-feira', 'terca':'Terça-feira', 'quarta':'Quarta-feira', 'quinta':'Quinta-feira', 'sexta':'Sexta-feira' };
    const diaSemana = mapaDia[dia];
    if (!diaSemana) return;
    const cabecalho = container.querySelector('thead tr');
    if (!cabecalho) return;
    const colunas = cabecalho.querySelectorAll('th');
    let colIndex = -1;
    colunas.forEach((th, idx) => {
        if (th.innerText.trim() === diaSemana) colIndex = idx;
    });
    if (colIndex === -1) return;
    linhas.forEach(linha => {
        const celulas = linha.querySelectorAll('td');
        if (celulas.length > colIndex) {
            const celula = celulas[colIndex];
            if (celula.innerText.trim() !== '-') linha.style.display = '';
            else linha.style.display = 'none';
        }
    });
};

// ==================== CHAT ====================
let chatInterval;
async function carregarMensagensChat() {
    const tipo = localStorage.getItem('tipoUsuario');
    let endpoint = `crud_api.php?action=getMensagens`;
    if (tipo === 'aluno') endpoint += `&destinatario_tipo=coordenacao`;
    if (tipo === 'professor') endpoint += `&destinatario_tipo=coordenacao`;
    if (tipo === 'coordenacao') endpoint += `&destinatario_tipo=geral`;
    let mensagens = await apiRequest(endpoint);
    if (!mensagens || mensagens.error) mensagens = JSON.parse(localStorage.getItem('chats') || '[]');
    const container = document.getElementById('chatMensagens');
    if (!container) return;
    const nome = localStorage.getItem('nomeUsuario');
    if (!mensagens.length) {
        container.innerHTML = `<div class="welcome-message"><i class="fas fa-comment-dots"></i><h4>Bem‑vindo ao Chat!</h4><p>Envie sua primeira mensagem</p></div>`;
        return;
    }
    container.innerHTML = mensagens.map(m => {
        const remetente = m.remetente || m.remetente_nome || 'Desconhecido';
        const ehMinha = (remetente === nome);
        return `<div class="chat-message ${ehMinha ? 'minha' : 'outra'}">
            <div class="message-sender"><strong>${remetente}</strong><small>${m.data || ''}</small></div>
            <p>${m.mensagem}</p>
        </div>`;
    }).join('');
    container.scrollTop = container.scrollHeight;
}
async function enviarMensagemChat() {
    const campo = document.getElementById('mensagemChat');
    const mensagem = campo?.value.trim();
    const remetente_id = localStorage.getItem('usuarioId');
    const remetente_tipo = localStorage.getItem('tipoUsuario');
    if (!mensagem) return mostrarToast('Digite uma mensagem', 'error');
    const result = await apiRequest('crud_api.php?action=addMensagem', 'POST', { remetente_id, remetente_tipo, destinatario_tipo: 'coordenacao', mensagem });
    if (result.success) {
        campo.value = '';
        await carregarMensagensChat();
    } else {
        let chats = JSON.parse(localStorage.getItem('chats') || '[]');
        chats.push({ remetente: localStorage.getItem('nomeUsuario'), mensagem, data: new Date().toLocaleString() });
        localStorage.setItem('chats', JSON.stringify(chats));
        campo.value = '';
        await carregarMensagensChat();
        mostrarToast('Mensagem enviada (apenas local)', 'success');
    }
}
function iniciarChat() {
    carregarMensagensChat();
    if (chatInterval) clearInterval(chatInterval);
    chatInterval = setInterval(carregarMensagensChat, 5000);
}

// ==================== PERFIL ====================
window.abrirUploadFoto = function() { document.getElementById('uploadFoto')?.click(); };
window.atualizarFotoPerfil = function(input) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
        document.getElementById('fotoPerfil').src = e.target.result;
        document.getElementById('topbarFoto').src = e.target.result;
        document.getElementById('sidebarFoto').src = e.target.result;
        mostrarToast('Foto atualizada (local)', 'success');
    };
    reader.readAsDataURL(file);
};
window.editarCampo = function(campo) {
    const modal = document.getElementById('editModal');
    const label = document.getElementById('editLabel');
    const input = document.getElementById('editInput');
    if (campo === 'nome') { label.innerText = 'Novo Nome:'; input.value = localStorage.getItem('nomeUsuario') || ''; }
    else if (campo === 'email') { label.innerText = 'Novo E-mail:'; input.value = localStorage.getItem('emailUsuario') || ''; }
    if (modal) modal.style.display = 'flex';
    window.campoEditando = campo;
};
window.fecharModal = function() { document.getElementById('editModal').style.display = 'none'; };
async function salvarEdicao() {
    const novoValor = document.getElementById('editInput')?.value.trim();
    if (!novoValor) return;
    const id = localStorage.getItem('usuarioId');
    if (window.campoEditando === 'nome') {
        const result = await apiRequest('crud_api.php?action=atualizarPerfil', 'POST', { usuario_id: id, campo: 'nome', valor: novoValor });
        if (result.success) {
            localStorage.setItem('nomeUsuario', novoValor);
            document.getElementById('perfilNome').innerText = novoValor;
            document.getElementById('sidebarNome').innerText = novoValor;
            mostrarToast('Nome atualizado!', 'success');
        } else mostrarToast('Erro', 'error');
    } else if (window.campoEditando === 'email') {
        const result = await apiRequest('crud_api.php?action=atualizarPerfil', 'POST', { usuario_id: id, campo: 'email', valor: novoValor });
        if (result.success) {
            localStorage.setItem('emailUsuario', novoValor);
            document.getElementById('perfilEmail').innerText = novoValor;
            mostrarToast('E-mail atualizado!', 'success');
        } else mostrarToast('Erro', 'error');
    }
    window.fecharModal();
}
window.alterarSenha = function() { document.getElementById('senhaModal').style.display = 'flex'; };
window.fecharSenhaModal = function() { document.getElementById('senhaModal').style.display = 'none'; };
async function salvarSenha() {
    const senhaAtual = document.getElementById('senhaAtual').value;
    const novaSenha = document.getElementById('novaSenha').value;
    const confirmar = document.getElementById('confirmarSenha').value;
    if (novaSenha !== confirmar) return mostrarToast('As senhas não coincidem', 'error');
    if (novaSenha.length < 6) return mostrarToast('Mínimo 6 caracteres', 'error');
    const result = await apiRequest('crud_api.php?action=alterarSenha', 'POST', { usuario_id: localStorage.getItem('usuarioId'), senha_atual: senhaAtual, nova_senha: novaSenha });
    if (result.success) {
        mostrarToast('Senha alterada!', 'success');
        window.fecharSenhaModal();
    } else mostrarToast(result.message || 'Senha atual incorreta', 'error');
}
window.salvarEdicao = salvarEdicao;
window.salvarSenha = salvarSenha;

// ==================== FUNÇÕES DO ALUNO ====================
async function carregarDadosAluno() {
    const nome = localStorage.getItem('nomeUsuario');
    const doc = localStorage.getItem('docUsuario');
    const email = localStorage.getItem('emailUsuario');
    document.getElementById('nomeAluno') && (document.getElementById('nomeAluno').innerText = nome || 'Aluno');
    document.getElementById('nomeAlunoTopo') && (document.getElementById('nomeAlunoTopo').innerText = nome || 'Aluno');
    document.getElementById('sidebarNome') && (document.getElementById('sidebarNome').innerText = nome || 'Usuário');
    document.getElementById('perfilNome') && (document.getElementById('perfilNome').innerText = nome || 'Não informado');
    document.getElementById('perfilDoc') && (document.getElementById('perfilDoc').innerText = doc || 'Não informado');
    document.getElementById('perfilEmail') && (document.getElementById('perfilEmail').innerText = email || 'Não informado');
    const dados = await apiRequest(`get_dados.php?id=${localStorage.getItem('usuarioId')}`);
    if (dados && !dados.error) {
        document.getElementById('perfilCurso') && (document.getElementById('perfilCurso').innerText = dados.curso || 'DS');
        document.getElementById('perfilModulo') && (document.getElementById('perfilModulo').innerText = dados.ano_modulo || '2º Módulo');
        document.getElementById('perfilTurno') && (document.getElementById('perfilTurno').innerText = dados.turno || 'Manhã');
    }
    await Promise.all([carregarAvisos(), carregarEventos(), carregarHorarios(), carregarSolicitacoesAluno(), carregarNotas()]);
    iniciarChat();
}

// ==================== FUNÇÕES DO PROFESSOR ====================
async function carregarDadosProfessor() {
    const nome = localStorage.getItem('nomeUsuario');
    document.getElementById('nomeProfessor') && (document.getElementById('nomeProfessor').innerText = nome || 'Professor');
    document.getElementById('nomeProfessorTopo') && (document.getElementById('nomeProfessorTopo').innerText = nome || 'Professor');
    document.getElementById('sidebarNome') && (document.getElementById('sidebarNome').innerText = nome || 'Usuário');
    await Promise.all([carregarAvisosProfessor(), carregarEventosProfessor(), carregarListaMencoes(), carregarOcorrenciasProfessor()]);
}
async function carregarAvisosProfessor() {
    let avisos = await getData('crud_api.php?action=getAvisos', 'avisos');
    const container = document.getElementById('listaAvisosProfessor');
    if (container) container.innerHTML = avisos.map(a => `<div class="aviso-item"><h4>📢 ${a.titulo}</h4><p>${a.conteudo}</p><small>${a.data}</small></div>`).join('');
}
async function carregarEventosProfessor() {
    let eventos = await getData('crud_api.php?action=getEventos', 'eventos');
    const container = document.getElementById('listaEventosProfessor');
    if (container) container.innerHTML = eventos.map(e => `<div class="evento-item"><h4>🎉 ${e.titulo}</h4><p>${e.data} ${e.hora ? `às ${e.hora}` : ''}</p><p>${e.descricao}</p></div>`).join('');
}
async function carregarListaMencoes() {
    const profNome = localStorage.getItem('nomeUsuario');
    let mencoes = await apiRequest(`crud_api.php?action=getMencoes&professor=${encodeURIComponent(profNome)}`);
    if (!mencoes || mencoes.error) mencoes = JSON.parse(localStorage.getItem('mencoes') || '[]').filter(m => m.professor === profNome || m.professor_nome === profNome);
    const container = document.getElementById('listaMencoesProfessor');
    if (!container) return;
    if (!mencoes.length) { container.innerHTML = '<div class="empty-state"><i class="fas fa-star"></i><p>Nenhuma menção</p></div>'; return; }
    container.innerHTML = mencoes.slice(-10).reverse().map(m => `<div class="aviso-item"><strong>${m.aluno || m.aluno_nome}</strong> - ${m.disciplina}<br>Menção: ${m.mencao} | Turma: ${m.turma}<br><small>${m.data}</small></div>`).join('');
}
async function carregarOcorrenciasProfessor() {
    const profId = localStorage.getItem('usuarioId');
    let ocorrencias = await apiRequest(`crud_api.php?action=getOcorrencias&professor_id=${profId}`);
    if (!ocorrencias || ocorrencias.error) ocorrencias = JSON.parse(localStorage.getItem('ocorrencias') || '[]');
    const container = document.getElementById('listaOcorrenciasProfessor');
    if (!container) return;
    if (!ocorrencias.length) { container.innerHTML = '<div class="empty-state"><i class="fas fa-check-circle"></i><p>Nenhuma ocorrência</p></div>'; return; }
    container.innerHTML = ocorrencias.slice(-10).reverse().map(o => `<div class="aviso-item"><strong>${o.aluno || o.aluno_nome}</strong> - ${o.tipo}<br><p>${o.descricao}</p><small>${o.data}</small><span class="status ${o.status === 'pendente' ? 'pendente' : 'aprovado'}">${o.status === 'pendente' ? '⏳ Pendente' : '✅ Resolvido'}</span></div>`).join('');
}
// Funções de chamada
window.carregarAlunosChamada = function() {
    const turma = document.getElementById('turmaChamada')?.value;
    if (!turma) return;
    const alunos = [
        { id: 1, nome: 'João Aluno' }, { id: 2, nome: 'Maria Aluna' }, { id: 3, nome: 'Pedro Aluno' }
    ];
    const container = document.getElementById('listaAlunosChamada');
    if (container) {
        container.innerHTML = alunos.map(a => `
            <div class="student-item">
                <div class="student-name"><i class="fas fa-user-graduate"></i><span>${a.nome}</span></div>
                <div class="presenca-toggle"><label><input type="checkbox" class="presenca-checkbox"> Presente</label></div>
            </div>
        `).join('');
    }
};
window.salvarChamada = function() {
    const disciplina = document.getElementById('disciplinaChamada')?.value;
    const turma = document.getElementById('turmaChamada')?.value;
    const data = document.getElementById('dataChamada')?.value;
    if (!disciplina || !turma || !data) return mostrarToast('Preencha todos os campos', 'error');
    mostrarToast('Chamada salva com sucesso!', 'success');
};
window.marcarTodosPresentes = function() {
    document.querySelectorAll('.presenca-checkbox').forEach(cb => cb.checked = true);
};
window.limparChamada = function() {
    document.querySelectorAll('.presenca-checkbox').forEach(cb => cb.checked = false);
};
window.carregarAlunosMencoes = function() {
    const disciplina = document.getElementById('disciplinaMencao')?.value;
    const turma = document.getElementById('turmaMencao')?.value;
    if (!disciplina || !turma) return;
    const alunos = [
        { id: 1, nome: 'João Aluno' }, { id: 2, nome: 'Maria Aluna' }, { id: 3, nome: 'Pedro Aluno' }
    ];
    const container = document.getElementById('listaAlunosMencoes');
    if (container) {
        container.innerHTML = alunos.map(a => `
            <div class="student-item" data-aluno-nome="${a.nome}">
                <div class="student-name"><i class="fas fa-user-graduate"></i><span>${a.nome}</span></div>
                <div class="mencao-selector">
                    <select class="mencao-select"><option value="MB">MB</option><option value="B">B</option><option value="R">R</option><option value="I">I</option></select>
                    <button class="btn-sm" onclick="salvarMencaoIndividual(this, this.parentElement.parentElement.getAttribute('data-aluno-nome'))">Salvar</button>
                </div>
            </div>
        `).join('');
    }
};
window.salvarMencaoIndividual = function(btn, alunoNome) {
    const disciplina = document.getElementById('disciplinaMencao')?.value;
    const mencao = btn.parentElement.querySelector('.mencao-select').value;
    if (!disciplina) return mostrarToast('Selecione uma disciplina', 'error');
    let mencoes = JSON.parse(localStorage.getItem('mencoes') || '[]');
    mencoes.push({
        id: Date.now(),
        aluno: alunoNome,
        disciplina,
        mencao,
        turma: document.getElementById('turmaMencao')?.value,
        professor: localStorage.getItem('nomeUsuario'),
        bimestre: document.getElementById('bimestreMencao')?.value || 1,
        data: new Date().toLocaleString()
    });
    localStorage.setItem('mencoes', JSON.stringify(mencoes));
    mostrarToast(`Menção ${mencao} salva para ${alunoNome}`, 'success');
    carregarListaMencoes();
};
window.carregarAlunosOcorrencia = function() {
    const turma = document.getElementById('turmaOcorrencia')?.value;
    if (!turma) return;
    const alunos = [
        { id: 1, nome: 'João Aluno' }, { id: 2, nome: 'Maria Aluna' }, { id: 3, nome: 'Pedro Aluno' }
    ];
    const select = document.getElementById('alunoOcorrencia');
    if (select) {
        select.innerHTML = '<option value="">Selecione</option>';
        alunos.forEach(a => select.innerHTML += `<option value="${a.id}">${a.nome}</option>`);
    }
};
window.registrarOcorrencia = function() {
    const alunoSelect = document.getElementById('alunoOcorrencia');
    const alunoNome = alunoSelect.options[alunoSelect.selectedIndex]?.text;
    const descricao = document.getElementById('descricaoOcorrencia')?.value;
    if (!alunoNome || !descricao) return mostrarToast('Preencha todos os campos', 'error');
    let ocorrencias = JSON.parse(localStorage.getItem('ocorrencias') || '[]');
    ocorrencias.push({
        id: Date.now(),
        aluno: alunoNome,
        disciplina: document.getElementById('disciplinaOcorrencia')?.value,
        turma: document.getElementById('turmaOcorrencia')?.value,
        tipo: document.getElementById('tipoOcorrencia')?.value,
        descricao,
        professor: localStorage.getItem('nomeUsuario'),
        status: 'pendente',
        data: new Date().toLocaleString()
    });
    localStorage.setItem('ocorrencias', JSON.stringify(ocorrencias));
    mostrarToast('Ocorrência registrada', 'success');
    document.getElementById('descricaoOcorrencia').value = '';
    carregarOcorrenciasProfessor();
};

// ==================== FUNÇÕES DA COORDENAÇÃO ====================
async function carregarDadosCoordenacao() {
    const nome = localStorage.getItem('nomeUsuario');
    document.getElementById('nomeCoord') && (document.getElementById('nomeCoord').innerText = nome || 'Coordenador');
    document.getElementById('nomeCoordTopo') && (document.getElementById('nomeCoordTopo').innerText = nome || 'Coordenador');
    document.getElementById('sidebarNome') && (document.getElementById('sidebarNome').innerText = nome || 'Usuário');
    await Promise.all([carregarUsuarios(), carregarAvisosCoord(), carregarEventosCoord(), carregarSolicitacoesCoord(), carregarHorariosCoord()]);
}
async function carregarUsuarios() {
    let usuarios = await getData('crud_api.php?action=getUsuarios', 'usuarios');
    const container = document.getElementById('listaUsuarios');
    if (!container) return;
    const tipos = { aluno:'fa-user-graduate', professor:'fa-chalkboard-user', coordenacao:'fa-building' };
    container.innerHTML = usuarios.map(u => `
        <div class="user-card">
            <div class="user-avatar"><i class="fas ${tipos[u.tipo] || 'fa-user'}"></i></div>
            <div class="user-info"><h4>${u.nome}</h4><p>${u.tipo === 'aluno' ? 'Aluno' : u.tipo === 'professor' ? 'Professor' : 'Coordenação'}</p><p>📄 ${u.documento}</p><p>📧 ${u.email}</p></div>
            <div class="user-actions"><button class="btn-edit-user" onclick="mostrarToast('Edição em breve','info')"><i class="fas fa-edit"></i></button><button class="btn-delete-user" onclick="excluirUsuario(${u.id})"><i class="fas fa-trash"></i></button></div>
        </div>
    `).join('');
}
async function excluirUsuario(id) {
    if (!confirm('Excluir usuário permanentemente?')) return;
    const result = await apiRequest('crud_api.php?action=deleteUsuario', 'POST', { id });
    if (result.success) { mostrarToast('Usuário excluído', 'success'); await carregarUsuarios(); }
    else mostrarToast('Erro', 'error');
}
async function carregarAvisosCoord() {
    let avisos = await getData('crud_api.php?action=getAvisos', 'avisos');
    const container = document.getElementById('listaAvisosCoord');
    if (container) container.innerHTML = avisos.slice().reverse().map(a => `<div class="aviso-item"><h4>📢 ${a.titulo}</h4><p>${a.conteudo}</p><small>${a.data}</small><div class="aviso-actions"><button class="btn-sm" onclick="mostrarToast('Editar em breve','info')">Editar</button></div></div>`).join('');
}
async function carregarEventosCoord() {
    let eventos = await getData('crud_api.php?action=getEventos', 'eventos');
    const container = document.getElementById('listaEventosCoord');
    if (!container) return;
    const hoje = new Date().toISOString().slice(0,10);
    const futuros = eventos.filter(e => e.data >= hoje).sort((a,b)=>a.data.localeCompare(b.data));
    container.innerHTML = futuros.map(e => `<div class="evento-item"><h4>🎉 ${e.titulo}</h4><p>${e.data} ${e.hora ? `às ${e.hora}` : ''}</p><p>${e.descricao}</p></div>`).join('');
}
async function carregarSolicitacoesCoord() {
    let solicitacoes = await getData('crud_api.php?action=getSolicitacoes', 'solicitacoes');
    const container = document.getElementById('listaSolicitacoesCoord');
    if (!container) return;
    const statusTexto = { pendente:'⏳ Pendente', aprovado:'✅ Aprovado', recusado:'❌ Recusado' };
    container.innerHTML = solicitacoes.map(s => `
        <div class="solicitacao-item">
            <strong>${s.aluno || s.aluno_nome}</strong> - ${s.tipo}
            <p>${s.detalhes}</p>
            <small>${s.data}</small>
            <span class="status ${s.status}">${statusTexto[s.status]}</span>
            ${s.status === 'pendente' ? `<div class="solicitacao-acoes"><button class="btn-aprovar" onclick="aprovarSolicitacao(${s.id})">Aprovar</button><button class="btn-recusar" onclick="recusarSolicitacao(${s.id})">Recusar</button></div>` : ''}
        </div>
    `).join('');
}
async function aprovarSolicitacao(id) {
    const result = await apiRequest('crud_api.php?action=updateSolicitacao', 'POST', { id, status: 'aprovado' });
    if (result.success) { mostrarToast('Solicitação aprovada!', 'success'); await carregarSolicitacoesCoord(); }
    else {
        let solicitacoes = JSON.parse(localStorage.getItem('solicitacoes') || '[]');
        const index = solicitacoes.findIndex(s => s.id == id);
        if (index !== -1) { solicitacoes[index].status = 'aprovado'; localStorage.setItem('solicitacoes', JSON.stringify(solicitacoes)); }
        mostrarToast('Solicitação aprovada (local)', 'success');
        await carregarSolicitacoesCoord();
    }
}
async function recusarSolicitacao(id) {
    const result = await apiRequest('crud_api.php?action=updateSolicitacao', 'POST', { id, status: 'recusado' });
    if (result.success) { mostrarToast('Solicitação recusada', 'success'); await carregarSolicitacoesCoord(); }
    else {
        let solicitacoes = JSON.parse(localStorage.getItem('solicitacoes') || '[]');
        const index = solicitacoes.findIndex(s => s.id == id);
        if (index !== -1) { solicitacoes[index].status = 'recusado'; localStorage.setItem('solicitacoes', JSON.stringify(solicitacoes)); }
        mostrarToast('Solicitação recusada (local)', 'success');
        await carregarSolicitacoesCoord();
    }
}
async function carregarHorariosCoord() {
    let horarios = await getData('crud_api.php?action=getHorarios', 'horarios');
    const container = document.getElementById('gradeHorariosCoord');
    if (!container) return;
    const dias = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira'];
    let html = `<table><thead><tr><th>Horário</th>${dias.map(d=>`<th>${d}</th>`).join('')}<th>Ações</th></tr></thead><tbody>`;
    const periodos = ['07:30-08:20','08:20-09:10','09:30-10:20','10:20-11:10','11:10-12:00'];
    periodos.forEach(h => {
        html += `<tr><td><strong>${h}</strong></td>`;
        dias.forEach(dia => {
            const aula = horarios.find(hh => hh.dia === dia && hh.horario === h);
            html += `<td>${aula ? `${aula.disciplina}<br><small>${aula.professor}<br>Sala: ${aula.sala}</small>` : '-'}</td>`;
        });
        html += `<td><button class="btn-sm" onclick="editarHorarioPrompt(${aula?.id}, ${JSON.stringify(aula || {})})"><i class="fas fa-edit"></i></button> <button class="btn-sm btn-danger" onclick="excluirHorario(${aula?.id})"><i class="fas fa-trash"></i></button></td>`;
        html += `</tr>`;
    });
    html += `</tbody></table>`;
    container.innerHTML = html;
}
function editarHorarioPrompt(id, horario) {
    if (!id) return mostrarToast('Horário inválido', 'error');
    const novaDisciplina = prompt('Nova disciplina:', horario.disciplina || '');
    if (novaDisciplina) {
        let horarios = JSON.parse(localStorage.getItem('horarios') || '[]');
        const idx = horarios.findIndex(h => h.id == id);
        if (idx !== -1) {
            horarios[idx].disciplina = novaDisciplina;
            localStorage.setItem('horarios', JSON.stringify(horarios));
            carregarHorariosCoord();
            mostrarToast('Horário atualizado', 'success');
        }
    }
}
function excluirHorario(id) {
    if (!id) return;
    if (confirm('Excluir este horário?')) {
        let horarios = JSON.parse(localStorage.getItem('horarios') || '[]');
        horarios = horarios.filter(h => h.id != id);
        localStorage.setItem('horarios', JSON.stringify(horarios));
        carregarHorariosCoord();
        mostrarToast('Horário excluído', 'success');
    }
}
window.mostrarFormHorario = function() {
    const turma = prompt('Turma (ex: DS-2M):');
    const dia = prompt('Dia da semana:');
    const horario = prompt('Horário (ex: 07:30-08:20):');
    const disciplina = prompt('Disciplina:');
    const professor = prompt('Professor:');
    const sala = prompt('Sala:');
    if (turma && dia && horario && disciplina) {
        let horarios = JSON.parse(localStorage.getItem('horarios') || '[]');
        const newId = Date.now();
        horarios.push({ id: newId, turma, dia, horario, disciplina, professor, sala });
        localStorage.setItem('horarios', JSON.stringify(horarios));
        carregarHorariosCoord();
        mostrarToast('Horário adicionado', 'success');
    }
};
window.abrirModalUsuario = function() { mostrarToast('Cadastro de usuário em breve', 'info'); };
window.publicarAviso = async function() {
    const titulo = document.getElementById('tituloAviso')?.value;
    const conteudo = document.getElementById('conteudoAviso')?.value;
    if (!titulo || !conteudo) return mostrarToast('Preencha título e conteúdo', 'error');
    const result = await apiRequest('crud_api.php?action=addAviso', 'POST', { titulo, conteudo, importancia: 'Normal', destino: 'Todos' });
    if (result.success) {
        mostrarToast('Aviso publicado!', 'success');
        document.getElementById('tituloAviso').value = '';
        document.getElementById('conteudoAviso').value = '';
        await carregarAvisosCoord();
    } else {
        let avisos = JSON.parse(localStorage.getItem('avisos') || '[]');
        avisos.push({ id: Date.now(), titulo, conteudo, data: new Date().toLocaleString() });
        localStorage.setItem('avisos', JSON.stringify(avisos));
        mostrarToast('Aviso publicado (local)', 'success');
        await carregarAvisosCoord();
    }
};
window.publicarEvento = async function() {
    const titulo = document.getElementById('tituloEvento')?.value;
    const data = document.getElementById('dataEvento')?.value;
    if (!titulo || !data) return mostrarToast('Preencha título e data', 'error');
    const result = await apiRequest('crud_api.php?action=addEvento', 'POST', { titulo, data, descricao: document.getElementById('descEvento')?.value });
    if (result.success) {
        mostrarToast('Evento publicado!', 'success');
        await carregarEventosCoord();
    } else {
        let eventos = JSON.parse(localStorage.getItem('eventos') || '[]');
        eventos.push({ id: Date.now(), titulo, data, descricao: document.getElementById('descEvento')?.value });
        localStorage.setItem('eventos', JSON.stringify(eventos));
        mostrarToast('Evento publicado (local)', 'success');
        await carregarEventosCoord();
    }
};

// ==================== NAVEGAÇÃO DAS SEÇÕES ====================
window.mostrarSecao = function(secao) {
    const secoes = ['secaoInicio','secaoAvisos','secaoHorarios','secaoEventos','secaoNotas','secaoSolicitacoes','secaoChat','secaoPerfil'];
    secoes.forEach(s => document.getElementById(s) && (document.getElementById(s).style.display = 'none'));
    const ativa = document.getElementById(`secao${secao.charAt(0).toUpperCase()+secao.slice(1)}`);
    if (ativa) ativa.style.display = 'block';
    if (secao === 'avisos') carregarAvisos();
    if (secao === 'eventos') carregarEventos();
    if (secao === 'horarios') carregarHorarios();
    if (secao === 'solicitacoes') carregarSolicitacoesAluno();
    if (secao === 'notas') carregarNotas();
    if (secao === 'chat') iniciarChat();
};
window.mostrarSecaoProfessor = function(secao) {
    const secoes = ['secaoInicio','secaoChamada','secaoMencoes','secaoOcorrencias','secaoAvisos','secaoEventos','secaoChat','secaoPerfil'];
    secoes.forEach(s => document.getElementById(s) && (document.getElementById(s).style.display = 'none'));
    const ativa = document.getElementById(`secao${secao.charAt(0).toUpperCase()+secao.slice(1)}`);
    if (ativa) ativa.style.display = 'block';
    if (secao === 'avisos') carregarAvisosProfessor();
    if (secao === 'eventos') carregarEventosProfessor();
    if (secao === 'mencoes') carregarListaMencoes();
    if (secao === 'ocorrencias') carregarOcorrenciasProfessor();
};
window.mostrarSecaoCoord = function(secao) {
    const secoes = ['secaoInicio','secaoUsuarios','secaoAvisos','secaoEventos','secaoSolicitacoes','secaoHorarios','secaoChat','secaoRelatorios','secaoPerfil'];
    secoes.forEach(s => document.getElementById(s) && (document.getElementById(s).style.display = 'none'));
    const ativa = document.getElementById(`secao${secao.charAt(0).toUpperCase()+secao.slice(1)}`);
    if (ativa) ativa.style.display = 'block';
    if (secao === 'usuarios') carregarUsuarios();
    if (secao === 'avisos') carregarAvisosCoord();
    if (secao === 'eventos') carregarEventosCoord();
    if (secao === 'solicitacoes') carregarSolicitacoesCoord();
    if (secao === 'horarios') carregarHorariosCoord();
};
window.mudarAbaChat = function(aba, ev) {
    document.querySelectorAll('.chat-tab').forEach(t => t.classList.remove('active'));
    if (ev && ev.target) ev.target.classList.add('active');
    carregarMensagensChat();
};
window.gerarRelatorio = function(tipo) { mostrarToast(`Relatório ${tipo} (em desenvolvimento)`, 'info'); };
window.exportarRelatorio = function() { mostrarToast('Exportação CSV (em breve)', 'info'); };
window.filtrarSolicitacoes = filtrarSolicitacoes;
window.carregarListaMencoes = carregarListaMencoes;
window.carregarOcorrenciasProfessor = carregarOcorrenciasProfessor;
window.carregarUsuarios = carregarUsuarios;
window.carregarAvisosCoord = carregarAvisosCoord;
window.carregarEventosCoord = carregarEventosCoord;
window.carregarSolicitacoesCoord = carregarSolicitacoesCoord;
window.carregarHorariosCoord = carregarHorariosCoord;
window.carregarDadosAluno = carregarDadosAluno;
window.carregarDadosProfessor = carregarDadosProfessor;
window.carregarDadosCoordenacao = carregarDadosCoordenacao;
window.iniciarChat = iniciarChat;
window.enviarMensagemChat = enviarMensagemChat;

// ==================== FUNCIONALIDADES EXTRAS (placeholders) ====================
window.adicionarAnexoJustificativa = () => mostrarToast('Anexo simulado', 'info');
window.abrirGaleriaAvatares = () => mostrarToast('Galeria de avatares em breve', 'info');
window.gerarBoletimPDF = () => mostrarToast('PDF gerado (simulado)', 'success');
window.exportarParaExcel = () => mostrarToast('Excel exportado (simulado)', 'success');
window.criarGrupo = () => mostrarToast('Grupos em breve', 'info');
window.criarEnquete = () => mostrarToast('Enquetes em breve', 'info');
window.publicarRecado = () => mostrarToast('Recado simulado', 'success');
window.enviarPesquisaSatisfacao = () => mostrarToast('Pesquisa enviada', 'success');
window.avaliarEstrela = (rating) => mostrarToast(`Avaliação ${rating} estrelas`, 'success');
window.alternarTema = () => { document.body.classList.toggle('dark-mode'); mostrarToast('Tema alterado', 'success'); };
function carregarTema() { /* implementar se quiser */ }
function inicializarNotificacoes() { /* placeholder */ }

// ==================== RECUPERAR SENHA ====================
window.abrirModalRecuperarSenha = function() {
    const modal = document.getElementById('modalRecuperarSenha');
    if (modal) modal.style.display = 'flex';
};
window.fecharModalRecuperarSenha = function() {
    const modal = document.getElementById('modalRecuperarSenha');
    if (modal) modal.style.display = 'none';
};
window.enviarLinkRecuperacao = function() {
    const email = document.getElementById('emailRecuperacao')?.value;
    if (!email) return mostrarToast('Digite seu e-mail', 'error');
    const usuarios = JSON.parse(localStorage.getItem('usuarios') || '[]');
    const usuario = usuarios.find(u => u.email === email);
    if (!usuario) return mostrarToast('E-mail não encontrado', 'error');
    mostrarToast(`Link de recuperação enviado para ${email} (simulado)`, 'success');
    window.fecharModalRecuperarSenha();
};

// ==================== INICIALIZAÇÃO ====================
document.addEventListener('DOMContentLoaded', () => {
    initLocalStorageData();
    carregarTema();
    inicializarNotificacoes();
});