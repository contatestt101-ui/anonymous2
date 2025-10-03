// 🔥 SCRIPT PRINCIPAL COM FIREBASE INTEGRADO

// Aguardar carregamento do Firebase
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Iniciando aplicação Anonymous com Firebase');
    
    // Aguardar um pouco para garantir que o Firebase foi carregado
    setTimeout(initializeApp, 1000);
});

function initializeApp() {
    console.log('🔥 Inicializando aplicação...');
    
    // Verificar se Firebase foi carregado
    if (typeof window.db === 'undefined') {
        console.log('⏳ Aguardando Firebase...');
        setTimeout(initializeApp, 500);
        return;
    }
    
    console.log('✅ Firebase carregado! Inicializando funcionalidades...');
    
    // Inicializar funcionalidades baseadas na página atual
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    
    switch(currentPage) {
        case 'index.html':
        case '':
            initHomePage();
            break;
        case 'register.html':
            initRegisterPage();
            break;
        case 'login.html':
            initLoginPage();
            break;
        case 'dashboard.html':
            initDashboardPage();
            break;
        case 'mensagens.html':
            initMessagesPage();
            break;
        case 'admin.html':
            initAdminPage();
            break;
    }
    
    // Verificar estado de autenticação
    if (typeof window.checkAuthState === 'function') {
        window.checkAuthState(handleAuthStateChange);
    }
}

// 🏠 PÁGINA INICIAL
function initHomePage() {
    console.log('🏠 Inicializando página inicial');
    // Adicionar animações e efeitos visuais
    addPageAnimations();
}

// 📝 PÁGINA DE REGISTRO
function initRegisterPage() {
    console.log('📝 Inicializando página de registro');
    
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    addPageAnimations();
}

async function handleRegister(event) {
    event.preventDefault();
    
    const username = document.getElementById('regUsername').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;
    
    const errorDiv = document.getElementById('regError');
    const successDiv = document.getElementById('regSuccess');
    
    // Limpar mensagens anteriores
    if (errorDiv) errorDiv.textContent = '';
    if (successDiv) successDiv.textContent = '';
    
    // Validações
    if (password !== confirmPassword) {
        showError('regError', 'As senhas não coincidem');
        return;
    }
    
    if (password.length < 6) {
        showError('regError', 'A senha deve ter pelo menos 6 caracteres');
        return;
    }
    
    // Mostrar loading
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Criando conta...';
    submitBtn.disabled = true;
    
    try {
        // Criar conta usando Firebase
        const result = await window.createUserAccount(username, email, password);
        
        if (result.success) {
            showSuccess('regSuccess', 'Conta criada com sucesso! Redirecionando...');
            
            // Redirecionar para dashboard após 2 segundos
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 2000);
        } else {
            showError('regError', getErrorMessage(result.error));
        }
        
    } catch (error) {
        console.error('Erro no registro:', error);
        showError('regError', 'Erro interno. Tente novamente.');
    }
    
    // Restaurar botão
    submitBtn.textContent = originalText;
    submitBtn.disabled = false;
}

// 🔐 PÁGINA DE LOGIN
function initLoginPage() {
    console.log('🔐 Inicializando página de login');
    
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    addPageAnimations();
}

async function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('loginUsername').value.trim(); // Usando como email
    const password = document.getElementById('loginPassword').value;
    
    const errorDiv = document.getElementById('loginError');
    const successDiv = document.getElementById('loginSuccess');
    
    // Limpar mensagens anteriores
    if (errorDiv) errorDiv.textContent = '';
    if (successDiv) successDiv.textContent = '';
    
    // Mostrar loading
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Entrando...';
    submitBtn.disabled = true;
    
    try {
        // Fazer login usando Firebase
        const result = await window.loginUser(email, password);
        
        if (result.success) {
            showSuccess('loginSuccess', 'Login realizado com sucesso! Redirecionando...');
            
            // Redirecionar para dashboard após 1 segundo
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
        } else {
            showError('loginError', getErrorMessage(result.error));
        }
        
    } catch (error) {
        console.error('Erro no login:', error);
        showError('loginError', 'Erro interno. Tente novamente.');
    }
    
    // Restaurar botão
    submitBtn.textContent = originalText;
    submitBtn.disabled = false;
}

// 📊 PÁGINA DO DASHBOARD
function initDashboardPage() {
    console.log('📊 Inicializando dashboard');
    
    // Verificar se usuário está logado
    window.checkAuthState(async (authState) => {
        if (!authState.loggedIn) {
            window.location.href = 'login.html';
            return;
        }
        
        await loadDashboardData(authState.user);
    });
    
    // Configurar botão de logout
    const logoutBtn = document.getElementById('logout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
    
    // Configurar botão de copiar link
    const copyLinkBtn = document.getElementById('copyLink');
    if (copyLinkBtn) {
        copyLinkBtn.addEventListener('click', copyUserLink);
    }
    
    addPageAnimations();
}

async function loadDashboardData(user) {
    try {
        // Buscar dados do usuário
        const userDoc = await window.db.collection('users').doc(user.uid).get();
        const userData = userDoc.data();
        
        if (userData) {
            // Atualizar interface
            updateElement('dashUsername', `@${userData.username}`);
            updateElement('dashCredits', userData.credits || 0);
            
            // Atualizar link do usuário
            const userLink = `${window.location.origin}/mensagens.html?user=${userData.username}`;
            updateElement('userLink', userLink);
            
            // Carregar mensagens
            await loadUserMessages(user.uid);
            
            // Iniciar escuta em tempo real
            if (typeof window.listenToUserMessages === 'function') {
                window.listenToUserMessages(user.uid, updateMessagesDisplay);
            }
        }
        
    } catch (error) {
        console.error('Erro ao carregar dashboard:', error);
        showError('dashError', 'Erro ao carregar dados do dashboard');
    }
}

async function loadUserMessages(userId) {
    try {
        const result = await window.getUserMessages(userId);
        
        if (result.success) {
            updateMessagesDisplay(result.messages);
        } else {
            console.error('Erro ao carregar mensagens:', result.error);
        }
        
    } catch (error) {
        console.error('Erro ao carregar mensagens:', error);
    }
}

function updateMessagesDisplay(messages) {
    const container = document.getElementById('messagesContainer');
    if (!container) return;
    
    if (messages.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">📭</span>
                <p>Nenhuma mensagem ainda. Compartilhe seu link!</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = messages.map(message => `
        <div class="message-card" data-message-id="${message.id}">
            <div class="message-content">
                <p class="message-text">${message.message}</p>
                <div class="message-meta">
                    <span class="message-date">${formatDate(message.timestamp)}</span>
                    ${!message.revealed ? `
                        <button class="btn btn-small btn-primary reveal-btn" onclick="revealClues('${message.id}')">
                            ✨ Revelar Pistas (5 créditos)
                        </button>
                    ` : `
                        <div class="clues-revealed">
                            <p><strong>🕐 Horário:</strong> ${message.clues.timeClue}</p>
                            <p><strong>📱 Dispositivo:</strong> ${message.clues.deviceClue}</p>
                            <p><strong>🌍 Local:</strong> ${message.clues.locationClue}</p>
                        </div>
                    `}
                </div>
            </div>
        </div>
    `).join('');
}

// 💬 PÁGINA DE MENSAGENS
function initMessagesPage() {
    console.log('💬 Inicializando página de mensagens');
    
    // Pegar usuário da URL
    const urlParams = new URLSearchParams(window.location.search);
    const targetUser = urlParams.get('user');
    
    if (targetUser) {
        updateElement('targetUser', `@${targetUser}`);
    }
    
    // Configurar formulário
    const messageForm = document.getElementById('messageForm');
    if (messageForm) {
        messageForm.addEventListener('submit', handleSendMessage);
    }
    
    // Configurar contador de caracteres
    const messageText = document.getElementById('messageText');
    const charCounter = document.getElementById('charCounter');
    
    if (messageText && charCounter) {
        messageText.addEventListener('input', () => {
            const count = messageText.value.length;
            charCounter.textContent = `${count}/500`;
            
            if (count > 450) {
                charCounter.style.color = '#ff6b6b';
            } else {
                charCounter.style.color = 'var(--gray)';
            }
        });
    }
    
    addPageAnimations();
}

async function handleSendMessage(event) {
    event.preventDefault();
    
    const urlParams = new URLSearchParams(window.location.search);
    const targetUser = urlParams.get('user');
    const messageText = document.getElementById('messageText').value.trim();
    
    if (!targetUser) {
        showError('msgError', 'Usuário não especificado');
        return;
    }
    
    if (!messageText) {
        showError('msgError', 'Digite uma mensagem');
        return;
    }
    
    // Mostrar loading
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Enviando...';
    submitBtn.disabled = true;
    
    try {
        const result = await window.sendAnonymousMessage(targetUser, messageText);
        
        if (result.success) {
            // Limpar formulário
            document.getElementById('messageText').value = '';
            document.getElementById('charCounter').textContent = '0/500';
            
            // Mostrar modal de sucesso
            showModal('successModal');
        } else {
            showError('msgError', getErrorMessage(result.error));
        }
        
    } catch (error) {
        console.error('Erro ao enviar mensagem:', error);
        showError('msgError', 'Erro ao enviar mensagem. Tente novamente.');
    }
    
    // Restaurar botão
    submitBtn.textContent = originalText;
    submitBtn.disabled = false;
}

// 👑 PÁGINA ADMIN
function initAdminPage() {
    console.log('👑 Inicializando página admin');
    
    // Verificar se é admin (implementação simples)
    const isAdmin = localStorage.getItem('isAdmin') === 'true';
    
    if (!isAdmin) {
        // Mostrar formulário de login admin
        showAdminLogin();
    } else {
        // Carregar painel admin
        loadAdminPanel();
    }
}

// 🔧 FUNÇÕES AUXILIARES

function handleAuthStateChange(authState) {
    console.log('🔐 Estado de autenticação:', authState.loggedIn);
    
    // Salvar estado no localStorage para páginas que precisam
    if (authState.loggedIn) {
        localStorage.setItem('userLoggedIn', 'true');
        localStorage.setItem('userId', authState.user.uid);
    } else {
        localStorage.removeItem('userLoggedIn');
        localStorage.removeItem('userId');
    }
}

async function handleLogout() {
    try {
        const result = await window.logoutUser();
        
        if (result.success) {
            localStorage.removeItem('userLoggedIn');
            localStorage.removeItem('userId');
            localStorage.removeItem('isAdmin');
            
            window.location.href = 'index.html';
        }
        
    } catch (error) {
        console.error('Erro no logout:', error);
    }
}

function copyUserLink() {
    const linkElement = document.getElementById('userLink');
    if (linkElement) {
        const link = linkElement.textContent;
        
        if (navigator.clipboard) {
            navigator.clipboard.writeText(link).then(() => {
                showSuccess('dashSuccess', 'Link copiado para a área de transferência!');
            });
        } else {
            // Fallback para navegadores mais antigos
            const textArea = document.createElement('textarea');
            textArea.value = link;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            
            showSuccess('dashSuccess', 'Link copiado para a área de transferência!');
        }
    }
}

async function revealClues(messageId) {
    const userId = localStorage.getItem('userId');
    
    if (!userId) {
        showError('dashError', 'Usuário não logado');
        return;
    }
    
    try {
        const result = await window.revealMessageClues(messageId, userId);
        
        if (result.success) {
            showSuccess('dashSuccess', 'Pistas reveladas com sucesso!');
            
            // Recarregar mensagens
            await loadUserMessages(userId);
        } else {
            showError('dashError', getErrorMessage(result.error));
        }
        
    } catch (error) {
        console.error('Erro ao revelar pistas:', error);
        showError('dashError', 'Erro ao revelar pistas');
    }
}

function showError(elementId, message) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = message;
        element.style.display = 'block';
        
        // Esconder após 5 segundos
        setTimeout(() => {
            element.style.display = 'none';
        }, 5000);
    }
}

function showSuccess(elementId, message) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = message;
        element.style.display = 'block';
        
        // Esconder após 3 segundos
        setTimeout(() => {
            element.style.display = 'none';
        }, 3000);
    }
}

function updateElement(elementId, content) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = content;
    }
}

function formatDate(timestamp) {
    if (timestamp && timestamp.toDate) {
        return timestamp.toDate().toLocaleString('pt-BR');
    }
    return new Date(timestamp).toLocaleString('pt-BR');
}

function getErrorMessage(error) {
    const errorMessages = {
        'auth/email-already-in-use': 'Este email já está em uso',
        'auth/weak-password': 'Senha muito fraca',
        'auth/invalid-email': 'Email inválido',
        'auth/user-not-found': 'Usuário não encontrado',
        'auth/wrong-password': 'Senha incorreta',
        'auth/too-many-requests': 'Muitas tentativas. Tente novamente mais tarde',
        'Usuário não encontrado': 'Usuário não encontrado',
        'Créditos insuficientes': 'Você não tem créditos suficientes'
    };
    
    return errorMessages[error] || error || 'Erro desconhecido';
}

function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'flex';
    }
}

function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

function addPageAnimations() {
    // Adicionar animações de entrada
    const elements = document.querySelectorAll('.benefit-card, .step, .form-group, .message-card');
    
    elements.forEach((element, index) => {
        element.style.opacity = '0';
        element.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            element.style.transition = 'all 0.6s ease';
            element.style.opacity = '1';
            element.style.transform = 'translateY(0)';
        }, index * 100);
    });
}

// Funções globais para compatibilidade
window.showModal = showModal;
window.hideModal = hideModal;
window.revealClues = revealClues;

console.log('🔥 Script Firebase carregado com sucesso!');
