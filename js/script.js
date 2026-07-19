// ============================================================
//  CRESCENTE CONSTANTE – Script Principal (com Firebase)
// ============================================================

import { auth, db } from './firebase-config.js';
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    onAuthStateChanged,
    signOut,
    updateProfile
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";
import {
    doc,
    getDoc,
    setDoc,
    updateDoc,
    collection,
    addDoc,
    query,
    orderBy,
    onSnapshot,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";

// ============================================================
//  MAPA DE CATEGORIAS (para exibição legível nos cards)
// ============================================================

const categoriaLabels = {
    sms: 'SMS',
    qualidade: 'Qualidade',
    ferramentaria: 'Ferramentaria',
    manutencao: 'Manutenção',
    processos: 'Processos',
    soldagem: 'Soldagem',
    caldeiraria: 'Caldeiraria',
    funileiro: 'Funileiro',
    isolador: 'Isolador',
    outros: 'Outros'
};

// ============================================================
//  Validação simples de formato de e-mail
// ============================================================

function emailValido(email) {
    const regex = /^[^\s@.][^\s@]*@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

// ============================================================
//  TOAST – Notificação flutuante não-bloqueante
// ============================================================

function mostrarToast(mensagem, tipo = 'sucesso') {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const icone = tipo === 'sucesso' ? 'fa-circle-check' : tipo === 'erro' ? 'fa-circle-xmark' : 'fa-circle-info';

    const toast = document.createElement('div');
    toast.className = `toast ${tipo}`;
    toast.innerHTML = `<i class="fa-solid ${icone}"></i><span>${mensagem}</span>`;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('saindo');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ============================================================
//  Mostrar / Ocultar Senha
// ============================================================

function toggleSenha() {
    const input = document.getElementById('senha');
    const icone = document.getElementById('toggleSenha');
    if (input.type === 'password') {
        input.type = 'text';
        icone.classList.replace('fa-eye', 'fa-eye-slash');
    } else {
        input.type = 'password';
        icone.classList.replace('fa-eye-slash', 'fa-eye');
    }
}

function toggleConfirmar() {
    const input = document.getElementById('confirmarSenha');
    const icone = document.getElementById('toggleConfirmar');
    if (input.type === 'password') {
        input.type = 'text';
        icone.classList.replace('fa-eye', 'fa-eye-slash');
    } else {
        input.type = 'password';
        icone.classList.replace('fa-eye-slash', 'fa-eye');
    }
}

// ============================================================
//  LOGIN
// ============================================================

async function fazerLogin() {
    const email = document.getElementById('email').value.trim();
    const senha = document.getElementById('senha').value;

    if (email === '' || senha === '') {
        alert('Por favor, preencha todos os campos!');
        return;
    }

    if (!emailValido(email)) {
        alert('Digite um e-mail válido.');
        return;
    }

    try {
        await signInWithEmailAndPassword(auth, email, senha);
        window.location.href = 'pages/dashboard.html';
    } catch (error) {
        console.error(error);
        if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
            alert('E-mail ou senha incorretos.');
        } else if (error.code === 'auth/invalid-email') {
            alert('Digite um e-mail válido.');
        } else if (error.code === 'auth/too-many-requests') {
            alert('Muitas tentativas seguidas. Aguarde um instante e tente novamente.');
        } else {
            alert('Não foi possível fazer login. Tente novamente em instantes.');
        }
    }
}

// ============================================================
//  CADASTRO
// ============================================================

async function fazerCadastro() {
    const nome = document.getElementById('nome').value.trim();
    const email = document.getElementById('email').value.trim();
    const matricula = document.getElementById('matricula').value.trim();
    const senha = document.getElementById('senha').value;
    const confirmarSenha = document.getElementById('confirmarSenha').value;

    if (nome === '' || email === '' || matricula === '' || senha === '' || confirmarSenha === '') {
        alert('Por favor, preencha todos os campos!');
        return;
    }

    if (!emailValido(email)) {
        alert('Digite um e-mail válido.');
        return;
    }

    if (!email.endsWith('@rttshop.com.br')) {
        alert('Use seu e-mail corporativo @rttshop.com.br');
        return;
    }

    if (senha !== confirmarSenha) {
        alert('As senhas não coincidem!');
        return;
    }

    if (senha.length < 6) {
        alert('A senha precisa ter no mínimo 6 caracteres.');
        return;
    }

    try {
        const credenciais = await createUserWithEmailAndPassword(auth, email, senha);

        await updateProfile(credenciais.user, { displayName: nome });

        await setDoc(doc(db, 'usuarios', credenciais.user.uid), {
            nome: nome,
            email: email,
            matricula: matricula,
            role: 'colaborador',
            criadoEm: serverTimestamp()
        });

        alert('Cadastro realizado com sucesso! Faça seu login.');
        window.location.href = '../index.html';
    } catch (error) {
        console.error(error);
        if (error.code === 'auth/email-already-in-use') {
            alert('Este e-mail já está cadastrado.');
        } else if (error.code === 'auth/weak-password') {
            alert('Senha muito fraca. Use ao menos 6 caracteres.');
        } else if (error.code === 'auth/invalid-email') {
            alert('Digite um e-mail válido.');
        } else {
            alert('Não foi possível concluir o cadastro. Tente novamente em instantes.');
        }
    }
}

// ============================================================
//  ESQUECI MINHA SENHA
// ============================================================

async function enviarRecuperacao() {
    const email = document.getElementById('email').value.trim();

    if (email === '') {
        alert('Por favor, digite seu e-mail corporativo!');
        return;
    }

    if (!emailValido(email)) {
        alert('Digite um e-mail válido.');
        return;
    }

    if (!email.endsWith('@rttshop.com.br')) {
        alert('Use seu e-mail corporativo @rttshop.com.br');
        return;
    }

    try {
        await sendPasswordResetEmail(auth, email);
        document.getElementById('card-principal').style.display = 'none';
        document.getElementById('email-enviado').textContent = email;
        document.getElementById('card-confirmacao').style.display = 'block';
    } catch (error) {
        console.error(error);
        if (error.code === 'auth/user-not-found') {
            alert('Não encontramos cadastro com esse e-mail.');
        } else if (error.code === 'auth/invalid-email') {
            alert('Digite um e-mail válido.');
        } else {
            alert('Não foi possível enviar a recuperação. Tente novamente em instantes.');
        }
    }
}

// ============================================================
//  LOGOUT
// ============================================================

async function fazerLogout() {
    try {
        await signOut(auth);
        window.location.href = '../index.html';
    } catch (error) {
        console.error(error);
    }
}

// ============================================================
//  Mostrar Seção do Dashboard
// ============================================================

function mostrarSecao(id, elemento) {
    document.querySelectorAll('.secao').forEach(s => s.classList.remove('ativa'));
    document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('ativo'));
    document.getElementById(id).classList.add('ativa');
    if (elemento) elemento.classList.add('ativo');
}

// ============================================================
//  Menu Hambúrguer – abre/fecha a barra lateral
// ============================================================

function toggleMenu() {
    document.body.classList.toggle('menu-fechado');
}

// ============================================================
//  Menu de Perfil (dropdown "Ver perfil" / "Sair")
// ============================================================

function toggleMenuPerfil(event) {
    if (event) event.stopPropagation();
    const dropdown = document.getElementById('dropdown-perfil');
    if (dropdown) dropdown.classList.toggle('aberto');
}

document.addEventListener('click', () => {
    const dropdown = document.getElementById('dropdown-perfil');
    if (dropdown) dropdown.classList.remove('aberto');
});

// ============================================================
//  Ir para o feed de sugestões (usado pelos cards de resumo)
// ============================================================

function irParaSugestoes() {
    mostrarSecao('inicio', document.querySelector('.menu-nav .menu-item'));
    setTimeout(() => {
        const feed = document.getElementById('feed-recentes');
        if (feed) feed.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
}

// ============================================================
//  Enviar Sugestão (salva no Firestore)
// ============================================================

async function enviarSugestao() {
    const titulo = document.getElementById('titulo-sugestao').value.trim();
    const descricao = document.getElementById('descricao').value.trim();
    const categoria = document.getElementById('categoria').value;
    const visibilidade = document.getElementById('visibilidade').value;

    if (titulo === '' || descricao === '' || categoria === '') {
        alert('Por favor, preencha todos os campos!');
        return;
    }

    const usuario = auth.currentUser;
    if (!usuario) {
        alert('Sessão expirada. Faça login novamente.');
        window.location.href = '../index.html';
        return;
    }

    try {
        await addDoc(collection(db, 'sugestoes'), {
            titulo,
            descricao,
            categoria,
            visibilidade,
            status: 'pendente',
            autorNome: usuario.displayName || usuario.email,
            autorUid: usuario.uid,
            criadoEm: serverTimestamp()
        });

        mostrarToast('Sugestão enviada com sucesso!', 'sucesso');
        document.getElementById('titulo-sugestao').value = '';
        document.getElementById('descricao').value = '';
        document.getElementById('categoria').value = '';
        mostrarSecao('inicio', document.querySelector('.menu-nav .menu-item'));
    } catch (error) {
        console.error(error);
        mostrarToast('Erro ao enviar sugestão: ' + error.message, 'erro');
    }
}

// ============================================================
//  Atualizar status de uma sugestão (somente liderança)
// ============================================================

async function atualizarStatusSugestao(sugestaoId, novoStatus) {
    try {
        await updateDoc(doc(db, 'sugestoes', sugestaoId), {
            status: novoStatus,
            atualizadoEm: serverTimestamp()
        });

        const mensagens = {
            analise: 'Sugestão marcada como "Em análise".',
            aprovada: 'Sugestão aprovada com sucesso!',
            reprovada: 'Sugestão reprovada.'
        };

        mostrarToast(mensagens[novoStatus] || 'Status atualizado com sucesso!', 'sucesso');
    } catch (error) {
        console.error(error);
        mostrarToast('Erro ao atualizar sugestão: ' + error.message, 'erro');
    }
}

// ============================================================
//  Alternar Tema Escuro/Claro
// ============================================================

function alternarTema() {
    const html = document.documentElement;
    if (html.getAttribute('data-tema') === 'claro') {
        html.setAttribute('data-tema', 'escuro');
    } else {
        html.setAttribute('data-tema', 'claro');
    }
}

// ============================================================
//  Formatar tempo relativo ("Há 2 dias")
// ============================================================

function formatarTempo(timestamp) {
    if (!timestamp) return 'agora mesmo';
    const data = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const diffMs = Date.now() - data.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHoras = Math.floor(diffMin / 60);
    const diffDias = Math.floor(diffHoras / 24);

    if (diffMin < 1) return 'agora mesmo';
    if (diffMin < 60) return `Há ${diffMin} min`;
    if (diffHoras < 24) return `Há ${diffHoras}h`;
    if (diffDias === 1) return 'Há 1 dia';
    if (diffDias < 7) return `Há ${diffDias} dias`;
    const semanas = Math.floor(diffDias / 7);
    if (semanas === 1) return 'Há 1 semana';
    return `Há ${semanas} semanas`;
}

// ============================================================
//  Traduzir status para badge (classe + texto)
// ============================================================

function infoBadge(status) {
    if (status === 'aprovada') return { classe: 'aprovada', texto: 'Aprovada' };
    if (status === 'analise') return { classe: 'analise', texto: 'Em análise' };
    if (status === 'reprovada') return { classe: 'reprovada', texto: 'Reprovada' };
    return { classe: 'pendente', texto: 'Pendente' };
}

// ============================================================
//  Criar card de sugestão dinamicamente (visão colaborador)
// ============================================================

function criarCardSugestao(dados, mostrarAutor) {
    const badge = infoBadge(dados.status);
    const tempo = formatarTempo(dados.criadoEm);
    const categoriaTexto = categoriaLabels[dados.categoria] || dados.categoria;

    const div = document.createElement('div');
    div.className = 'card-sugestao';

    div.innerHTML = `
        <div class="sugestao-header">
            ${mostrarAutor
                ? `<div class="sugestao-autor"><i class="fa-solid fa-user-circle"></i><span>${dados.autorNome}</span></div>`
                : `<h3 style="margin:0;">${dados.titulo}</h3>`
            }
            <span class="badge ${badge.classe}">${badge.texto}</span>
        </div>
        ${mostrarAutor ? `<h3>${dados.titulo}</h3>` : ''}
        <p>${dados.descricao}</p>
        <div class="sugestao-footer">
            <span><i class="fa-regular fa-clock"></i> ${tempo}</span>
            <span><i class="fa-solid fa-tag"></i> ${categoriaTexto}</span>
        </div>
    `;

    return div;
}

// ============================================================
//  Criar card de aprovação (visão liderança, com botões)
// ============================================================

function criarCardAprovacao(dados) {
    const badge = infoBadge(dados.status);
    const tempo = formatarTempo(dados.criadoEm);
    const categoriaTexto = categoriaLabels[dados.categoria] || dados.categoria;

    const div = document.createElement('div');
    div.className = 'card-sugestao';

    div.innerHTML = `
        <div class="sugestao-header">
            <div class="sugestao-autor">
                <i class="fa-solid fa-user-circle"></i>
                <span>${dados.autorNome}</span>
            </div>
            <span class="badge ${badge.classe}">${badge.texto}</span>
        </div>
        <h3>${dados.titulo}</h3>
        <p>${dados.descricao}</p>
        <div class="sugestao-footer">
            <span><i class="fa-regular fa-clock"></i> ${tempo}</span>
            <span><i class="fa-solid fa-tag"></i> ${categoriaTexto}</span>
        </div>
        <div class="acoes-aprovacao">
            <button class="btn-acao btn-analise" onclick="atualizarStatusSugestao('${dados.id}', 'analise')">
                <i class="fa-solid fa-magnifying-glass"></i> Em análise
            </button>
            <button class="btn-acao btn-aprovar" onclick="atualizarStatusSugestao('${dados.id}', 'aprovada')">
                <i class="fa-solid fa-check"></i> Aprovar
            </button>
            <button class="btn-acao btn-reprovar" onclick="atualizarStatusSugestao('${dados.id}', 'reprovada')">
                <i class="fa-solid fa-xmark"></i> Reprovar
            </button>
        </div>
    `;

    return div;
}

// ============================================================
//  Iniciar Dashboard (carrega dados reais do Firestore)
// ============================================================

async function iniciarDashboard(usuario) {
    const nomeSpan = document.getElementById('nome-usuario');
    if (nomeSpan) nomeSpan.textContent = usuario.displayName || usuario.email;

    const dropdownNome = document.getElementById('dropdown-nome');
    const dropdownEmail = document.getElementById('dropdown-email');
    if (dropdownNome) dropdownNome.textContent = usuario.displayName || usuario.email;
    if (dropdownEmail) dropdownEmail.textContent = usuario.email;

    let papelUsuario = 'colaborador';
    try {
        const snapUsuario = await getDoc(doc(db, 'usuarios', usuario.uid));
        if (snapUsuario.exists() && snapUsuario.data().role) {
            papelUsuario = snapUsuario.data().role;
        }
    } catch (error) {
        console.error('Erro ao verificar papel do usuário:', error);
    }

    const navAprovacoes = document.getElementById('nav-aprovacoes');
    if (navAprovacoes && papelUsuario === 'lideranca') {
        navAprovacoes.style.display = 'flex';
    }

    const feedInicio = document.getElementById('feed-recentes');
    const feedProjetos = document.getElementById('feed-meus-projetos');
    const feedAprovacoes = document.getElementById('feed-aprovacoes');
    const totalEl = document.getElementById('total-sugestoes');
    const aprovadasEl = document.getElementById('total-aprovadas');
    const analiseEl = document.getElementById('total-analise');
    const colaboradoresEl = document.getElementById('total-colaboradores');

    const qSugestoes = query(collection(db, 'sugestoes'), orderBy('criadoEm', 'desc'));

    onSnapshot(qSugestoes, (snapshot) => {
        const todas = [];
        snapshot.forEach(docSnap => todas.push({ id: docSnap.id, ...docSnap.data() }));

        if (feedInicio) {
            feedInicio.innerHTML = '';
            if (todas.length === 0) {
                feedInicio.innerHTML = '<p style="color: var(--texto-sec);">Nenhuma sugestão enviada ainda. Seja o primeiro!</p>';
            } else {
                todas.slice(0, 10).forEach(s => feedInicio.appendChild(criarCardSugestao(s, true)));
            }
        }

        if (feedProjetos) {
            feedProjetos.innerHTML = '';
            const minhas = todas.filter(s => s.autorUid === usuario.uid);
            if (minhas.length === 0) {
                feedProjetos.innerHTML = '<p style="color: var(--texto-sec);">Você ainda não enviou nenhuma sugestão.</p>';
            } else {
                minhas.forEach(s => feedProjetos.appendChild(criarCardSugestao(s, false)));
            }
        }

        if (feedAprovacoes && papelUsuario === 'lideranca') {
            feedAprovacoes.innerHTML = '';
            const pendentes = todas.filter(s => s.status === 'pendente' || s.status === 'analise');
            if (pendentes.length === 0) {
                feedAprovacoes.innerHTML = '<p style="color: var(--texto-sec);">Nenhuma sugestão aguardando avaliação.</p>';
            } else {
                pendentes.forEach(s => feedAprovacoes.appendChild(criarCardAprovacao(s)));
            }
        }

        if (totalEl) totalEl.textContent = todas.length;
        if (aprovadasEl) aprovadasEl.textContent = todas.filter(s => s.status === 'aprovada').length;
        if (analiseEl) analiseEl.textContent = todas.filter(s => s.status === 'analise').length;
    });

    onSnapshot(collection(db, 'usuarios'), (snapshot) => {
        if (colaboradoresEl) colaboradoresEl.textContent = snapshot.size;

        const grid = document.getElementById('grid-colaboradores');
        if (grid) {
            grid.innerHTML = '';
            snapshot.forEach(docSnap => {
                const dados = docSnap.data();
                const div = document.createElement('div');
                div.className = 'card-colaborador';
                div.innerHTML = `
                    <i class="fa-solid fa-user-circle"></i>
                    <h3>${dados.nome}</h3>
                    <p>${dados.email}</p>
                `;
                grid.appendChild(div);
            });
        }
    });
}

// ============================================================
//  Proteção de rota do Dashboard
// ============================================================

onAuthStateChanged(auth, (usuario) => {
    const estaNoDashboard = window.location.pathname.includes('dashboard.html');

    if (estaNoDashboard) {
        if (!usuario) {
            window.location.href = '../index.html';
        } else {
            iniciarDashboard(usuario);
        }
    }
});

// ============================================================
//  Expor funções no escopo global (necessário para onclick="")
// ============================================================

window.toggleSenha = toggleSenha;
window.toggleConfirmar = toggleConfirmar;
window.fazerLogin = fazerLogin;
window.fazerCadastro = fazerCadastro;
window.enviarRecuperacao = enviarRecuperacao;
window.fazerLogout = fazerLogout;
window.mostrarSecao = mostrarSecao;
window.enviarSugestao = enviarSugestao;
window.alternarTema = alternarTema;
window.atualizarStatusSugestao = atualizarStatusSugestao;
window.toggleMenu = toggleMenu;
window.toggleMenuPerfil = toggleMenuPerfil;
window.irParaSugestoes = irParaSugestoes;