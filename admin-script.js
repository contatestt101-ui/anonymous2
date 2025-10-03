// 👑 PAINEL ADMIN - JAVASCRIPT COMPLETO COM FIREBASE

// Variáveis globais
let currentUser = null;
let allUsers = [];
let allMessages = [];
let realTimeListeners = [];

// Aguardar carregamento do DOM
document.addEventListener('DOMContentLoaded', function() {
    console.log('👑 Iniciando painel administrativo...');
    initAdminPanel();
});

// 🚀 INICIALIZAÇÃO DO PAINEL
function initAdminPanel() {
    // Verificar se é a página admin
    if (!window.location.pathname.includes('admin.html')) {
        return;
    }
    
    // Aguardar Firebase
    if (typeof window.db === 'undefined') {
        console.log('⏳ Aguardando Firebase para admin...');
        setTimeout(initAdminPanel, 500);
        return;
    }
    
    console.log('🔥 Firebase carregado! Inicializando admin...');
    
    // Verificar se admin está logado
    const isAdminLoggedIn = localStorage.getItem('adminLoggedIn') === 'true';
    
    if (isAdminLoggedIn) {
        showAdminPanel();
    } else {
        showAdminLogin();
    }
    
    // Configurar eventos
    setupAdminEvents();
}

// 🔐 SISTEMA DE LOGIN ADMIN
function showAdminLogin() {
    document.getElementById('adminLogin').style.display = 'flex';
    document.getElementById('adminPanel').style.display = 'none';
}

function showAdminPanel() {
    document.getElementById('adminLogin').style.display = 'none';
    document.getElementById('adminPanel').style.display = 'flex';
    
    // Carregar dados iniciais
    loadDashboardData();
    loadAllUsers();
    loadAllMessages();
    
    // Iniciar listeners em tempo real
    startRealTimeListeners();
}

function setupAdminEvents() {
    // Login form
    const loginForm = document.getElementById('adminLoginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleAdminLogin);
    }
    
    // Logout button
    const logoutBtn = document.getElementById('adminLogout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleAdminLogout);
    }
    
    // Navegação
    const navButtons = document.querySelectorAll('.admin-nav-btn');
    navButtons.forEach(btn => {
        btn.addEventListener('click', () => switchAdminSection(btn.dataset.section));
    });
    
    // Busca de usuários
    const userSearch = document.getElementById('userSearch');
    if (userSearch) {
        userSearch.addEventListener('input', filterUsers);
    }
    
    // Filtro de mensagens
    const messageFilter = document.getElementById('messageFilter');
    if (messageFilter) {
        messageFilter.addEventListener('change', filterMessages);
    }
}

async function handleAdminLogin(event) {
    event.preventDefault();
    
    const username = document.getElementById('adminUser').value.trim();
    const password = document.getElementById('adminPass').value.trim();
    const errorDiv = document.getElementById('adminLoginError');
    
    // Limpar erro anterior
    errorDiv.style.display = 'none';
    
    // Verificar credenciais (simples para demo)
    if (username === 'riverrojo' && password === '@Ga05121968') {
        localStorage.setItem('adminLoggedIn', 'true');
        localStorage.setItem('adminUser', username);
        
        showAdminPanel();
        
        // Log da atividade
        logAdminActivity('🔐 Admin fez login no sistema');
        
    } else {
        errorDiv.textContent = 'Credenciais inválidas!';
        errorDiv.style.display = 'block';
    }
}

function handleAdminLogout() {
    localStorage.removeItem('adminLoggedIn');
    localStorage.removeItem('adminUser');
    
    // Parar listeners
    stopRealTimeListeners();
    
    showAdminLogin();
    
    // Log da atividade
    logAdminActivity('🚪 Admin fez logout do sistema');
}

// 📊 DASHBOARD
async function loadDashboardData() {
    try {
        console.log('📊 Carregando dados do dashboard...');
        
        // Buscar estatísticas
        const stats = await getSystemStats();
        
        // Atualizar cards de estatísticas
        updateElement('totalUsers', stats.totalUsers);
        updateElement('totalMessages', stats.totalMessages);
        updateElement('totalCredits', stats.totalCredits);
        updateElement('todayMessages', stats.todayMessages);
        updateElement('activeUsers', stats.activeUsers);
        updateElement('conversionRate', stats.conversionRate + '%');
        updateElement('messagesPerUser', stats.messagesPerUser.toFixed(1));
        
        // Carregar atividades recentes
        loadRecentActivity();
        
        console.log('✅ Dashboard carregado com sucesso!');
        
    } catch (error) {
        console.error('❌ Erro ao carregar dashboard:', error);
    }
}

async function getSystemStats() {
    try {
        // Buscar usuários
        const usersResult = await window.getAllUsers();
        const users = usersResult.success ? usersResult.users : [];
        
        // Buscar mensagens
        const messagesResult = await window.getAllMessages();
        const messages = messagesResult.success ? messagesResult.messages : [];
        
        // Calcular estatísticas
        const totalUsers = users.length;
        const totalMessages = messages.length;
        const totalCredits = users.reduce((sum, user) => sum + (user.credits || 0), 0);
        
        // Mensagens de hoje
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayMessages = messages.filter(msg => {
            const msgDate = msg.timestamp?.toDate ? msg.timestamp.toDate() : new Date(msg.timestamp);
            return msgDate >= today;
        }).length;
        
        // Usuários ativos (últimos 7 dias)
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        const activeUsers = users.filter(user => {
            const userDate = user.createdAt?.toDate ? user.createdAt.toDate() : new Date(user.createdAt);
            return userDate >= weekAgo;
        }).length;
        
        // Taxa de conversão (usuários com mensagens)
        const usersWithMessages = new Set(messages.map(msg => msg.targetUserId)).size;
        const conversionRate = totalUsers > 0 ? (usersWithMessages / totalUsers * 100) : 0;
        
        // Mensagens por usuário
        const messagesPerUser = totalUsers > 0 ? totalMessages / totalUsers : 0;
        
        return {
            totalUsers,
            totalMessages,
            totalCredits,
            todayMessages,
            activeUsers,
            conversionRate,
            messagesPerUser
        };
        
    } catch (error) {
        console.error('Erro ao calcular estatísticas:', error);
        return {
            totalUsers: 0,
            totalMessages: 0,
            totalCredits: 0,
            todayMessages: 0,
            activeUsers: 0,
            conversionRate: 0,
            messagesPerUser: 0
        };
    }
}

async function loadRecentActivity() {
    const container = document.getElementById('recentActivity');
    if (!container) return;
    
    try {
        // Buscar atividades recentes (últimas 10)
        const activities = await getRecentActivities();
        
        if (activities.length === 0) {
            container.innerHTML = `
                <div class="admin-activity-item">
                    <span class="admin-activity-icon">📭</span>
                    <span class="admin-activity-text">Nenhuma atividade recente</span>
                    <span class="admin-activity-time">-</span>
                </div>
            `;
            return;
        }
        
        container.innerHTML = activities.map(activity => `
            <div class="admin-activity-item">
                <span class="admin-activity-icon">${activity.icon}</span>
                <span class="admin-activity-text">${activity.text}</span>
                <span class="admin-activity-time">${activity.time}</span>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Erro ao carregar atividades:', error);
        container.innerHTML = `
            <div class="admin-activity-item">
                <span class="admin-activity-icon">❌</span>
                <span class="admin-activity-text">Erro ao carregar atividades</span>
                <span class="admin-activity-time">Agora</span>
            </div>
        `;
    }
}

async function getRecentActivities() {
    try {
        const activities = [];
        
        // Buscar usuários recentes
        const usersResult = await window.getAllUsers();
        if (usersResult.success) {
            const recentUsers = usersResult.users
                .sort((a, b) => {
                    const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
                    const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
                    return dateB - dateA;
                })
                .slice(0, 5);
            
            recentUsers.forEach(user => {
                const date = user.createdAt?.toDate ? user.createdAt.toDate() : new Date(user.createdAt);
                activities.push({
                    icon: '👤',
                    text: `Novo usuário: ${user.username}`,
                    time: formatTimeAgo(date),
                    timestamp: date
                });
            });
        }
        
        // Buscar mensagens recentes
        const messagesResult = await window.getAllMessages();
        if (messagesResult.success) {
            const recentMessages = messagesResult.messages
                .sort((a, b) => {
                    const dateA = a.timestamp?.toDate ? a.timestamp.toDate() : new Date(a.timestamp);
                    const dateB = b.timestamp?.toDate ? b.timestamp.toDate() : new Date(b.timestamp);
                    return dateB - dateA;
                })
                .slice(0, 5);
            
            recentMessages.forEach(msg => {
                const date = msg.timestamp?.toDate ? msg.timestamp.toDate() : new Date(msg.timestamp);
                activities.push({
                    icon: '💬',
                    text: `Nova mensagem para ${msg.targetUsername}`,
                    time: formatTimeAgo(date),
                    timestamp: date
                });
            });
        }
        
        // Ordenar por data e retornar os 10 mais recentes
        return activities
            .sort((a, b) => b.timestamp - a.timestamp)
            .slice(0, 10);
            
    } catch (error) {
        console.error('Erro ao buscar atividades:', error);
        return [];
    }
}

// 👥 GERENCIAMENTO DE USUÁRIOS
async function loadAllUsers() {
    try {
        console.log('👥 Carregando todos os usuários...');
        
        const result = await window.getAllUsers();
        
        if (result.success) {
            allUsers = result.users;
            displayUsers(allUsers);
            populateUserSelect();
            console.log(`✅ ${allUsers.length} usuários carregados!`);
        } else {
            console.error('❌ Erro ao carregar usuários:', result.error);
            displayUsersError();
        }
        
    } catch (error) {
        console.error('❌ Erro ao carregar usuários:', error);
        displayUsersError();
    }
}

function displayUsers(users) {
    const tbody = document.getElementById('usersTableBody');
    if (!tbody) return;
    
    if (users.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="admin-table-loading">
                    Nenhum usuário encontrado
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = users.map(user => {
        const createdDate = user.createdAt?.toDate ? user.createdAt.toDate() : new Date(user.createdAt);
        const messageCount = allMessages.filter(msg => msg.targetUserId === user.id).length;
        
        return `
            <tr>
                <td>${user.id.substring(0, 8)}...</td>
                <td><strong>${user.username}</strong></td>
                <td>${user.email}</td>
                <td>
                    <span style="color: #FFD700; font-weight: 600;">
                        ${user.credits || 0}
                    </span>
                </td>
                <td>${messageCount}</td>
                <td>${createdDate.toLocaleDateString('pt-BR')}</td>
                <td>
                    <span class="admin-status-badge admin-status-active">
                        Ativo
                    </span>
                </td>
                <td>
                    <button class="admin-btn admin-btn-secondary" style="padding: 5px 10px; font-size: 0.8rem; margin-right: 5px;" onclick="editUser('${user.id}')">
                        ✏️ Editar
                    </button>
                    <button class="admin-btn admin-btn-primary" style="padding: 5px 10px; font-size: 0.8rem; margin-right: 5px;" onclick="addCreditsToUserAdmin('${user.id}')">
                        💰 Créditos
                    </button>
                    <button class="admin-btn admin-btn-danger" style="padding: 5px 10px; font-size: 0.8rem;" onclick="banUser('${user.id}')">
                        🚫 Banir
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function displayUsersError() {
    const tbody = document.getElementById('usersTableBody');
    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="admin-table-loading" style="color: #ff6b7a;">
                    ❌ Erro ao carregar usuários
                </td>
            </tr>
        `;
    }
}

function filterUsers() {
    const searchTerm = document.getElementById('userSearch').value.toLowerCase();
    
    const filteredUsers = allUsers.filter(user => 
        user.username.toLowerCase().includes(searchTerm) ||
        user.email.toLowerCase().includes(searchTerm) ||
        user.id.toLowerCase().includes(searchTerm)
    );
    
    displayUsers(filteredUsers);
}

function populateUserSelect() {
    const select = document.getElementById('creditUserId');
    if (!select) return;
    
    select.innerHTML = '<option value="">Selecione um usuário</option>';
    
    allUsers.forEach(user => {
        const option = document.createElement('option');
        option.value = user.id;
        option.textContent = `${user.username} (${user.credits || 0} créditos)`;
        select.appendChild(option);
    });
}

// 💬 GERENCIAMENTO DE MENSAGENS
async function loadAllMessages() {
    try {
        console.log('💬 Carregando todas as mensagens...');
        
        const result = await window.getAllMessages();
        
        if (result.success) {
            allMessages = result.messages;
            displayMessages(allMessages);
            console.log(`✅ ${allMessages.length} mensagens carregadas!`);
        } else {
            console.error('❌ Erro ao carregar mensagens:', result.error);
            displayMessagesError();
        }
        
    } catch (error) {
        console.error('❌ Erro ao carregar mensagens:', error);
        displayMessagesError();
    }
}

function displayMessages(messages) {
    const tbody = document.getElementById('messagesTableBody');
    if (!tbody) return;
    
    if (messages.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="admin-table-loading">
                    Nenhuma mensagem encontrada
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = messages.map(msg => {
        const msgDate = msg.timestamp?.toDate ? msg.timestamp.toDate() : new Date(msg.timestamp);
        const messagePreview = msg.message.length > 50 ? 
            msg.message.substring(0, 50) + '...' : 
            msg.message;
        
        return `
            <tr>
                <td>${msg.id.substring(0, 8)}...</td>
                <td><strong>@${msg.targetUsername}</strong></td>
                <td>
                    <span title="${msg.message}">
                        ${messagePreview}
                    </span>
                </td>
                <td>${msgDate.toLocaleString('pt-BR')}</td>
                <td>
                    ${msg.revealed ? 
                        '<span class="admin-status-badge admin-status-active">Sim</span>' : 
                        '<span class="admin-status-badge admin-status-pending">Não</span>'
                    }
                </td>
                <td>
                    <button class="admin-btn admin-btn-secondary" style="padding: 5px 10px; font-size: 0.8rem; margin-right: 5px;" onclick="viewMessage('${msg.id}')">
                        👁️ Ver
                    </button>
                    <button class="admin-btn admin-btn-danger" style="padding: 5px 10px; font-size: 0.8rem;" onclick="deleteMessage('${msg.id}')">
                        🗑️ Excluir
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function displayMessagesError() {
    const tbody = document.getElementById('messagesTableBody');
    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="admin-table-loading" style="color: #ff6b7a;">
                    ❌ Erro ao carregar mensagens
                </td>
            </tr>
        `;
    }
}

function filterMessages() {
    const filter = document.getElementById('messageFilter').value;
    const now = new Date();
    let filteredMessages = [...allMessages];
    
    switch (filter) {
        case 'today':
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            filteredMessages = allMessages.filter(msg => {
                const msgDate = msg.timestamp?.toDate ? msg.timestamp.toDate() : new Date(msg.timestamp);
                return msgDate >= today;
            });
            break;
            
        case 'week':
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            filteredMessages = allMessages.filter(msg => {
                const msgDate = msg.timestamp?.toDate ? msg.timestamp.toDate() : new Date(msg.timestamp);
                return msgDate >= weekAgo;
            });
            break;
            
        case 'month':
            const monthAgo = new Date();
            monthAgo.setMonth(monthAgo.getMonth() - 1);
            filteredMessages = allMessages.filter(msg => {
                const msgDate = msg.timestamp?.toDate ? msg.timestamp.toDate() : new Date(msg.timestamp);
                return msgDate >= monthAgo;
            });
            break;
    }
    
    displayMessages(filteredMessages);
}

// 💰 GERENCIAMENTO DE CRÉDITOS
function showAddCreditsModal() {
    const modal = document.getElementById('addCreditsModal');
    if (modal) {
        modal.classList.add('show');
    }
}

function hideAddCreditsModal() {
    const modal = document.getElementById('addCreditsModal');
    if (modal) {
        modal.classList.remove('show');
    }
    
    // Limpar formulário
    document.getElementById('addCreditsForm').reset();
}

async function addCreditsToUser() {
    const userId = document.getElementById('creditUserId').value;
    const amount = parseInt(document.getElementById('creditAmount').value);
    const reason = document.getElementById('creditReason').value;
    
    if (!userId || !amount || amount <= 0) {
        alert('Por favor, preencha todos os campos corretamente.');
        return;
    }
    
    try {
        // Adicionar créditos usando a função do Firebase
        const result = await window.addCreditsToUser(userId, amount);
        
        if (result.success) {
            alert(`✅ ${amount} créditos adicionados com sucesso!`);
            
            // Log da atividade
            const user = allUsers.find(u => u.id === userId);
            logAdminActivity(`💰 Admin adicionou ${amount} créditos para ${user?.username || 'usuário'} - Motivo: ${reason || 'Não informado'}`);
            
            // Atualizar dados
            await loadAllUsers();
            await loadDashboardData();
            
            hideAddCreditsModal();
        } else {
            alert('❌ Erro ao adicionar créditos: ' + result.error);
        }
        
    } catch (error) {
        console.error('Erro ao adicionar créditos:', error);
        alert('❌ Erro interno ao adicionar créditos.');
    }
}

function addCreditsToUserAdmin(userId) {
    // Pré-selecionar usuário no modal
    document.getElementById('creditUserId').value = userId;
    showAddCreditsModal();
}

// 🔧 AÇÕES DE USUÁRIO
async function editUser(userId) {
    const user = allUsers.find(u => u.id === userId);
    if (!user) return;
    
    const newUsername = prompt(`Editar nome de usuário de "${user.username}":`, user.username);
    if (!newUsername || newUsername === user.username) return;
    
    try {
        // Atualizar no Firebase
        await window.db.collection('users').doc(userId).update({
            username: newUsername
        });
        
        alert('✅ Usuário atualizado com sucesso!');
        
        // Log da atividade
        logAdminActivity(`✏️ Admin editou usuário: ${user.username} → ${newUsername}`);
        
        // Recarregar dados
        await loadAllUsers();
        
    } catch (error) {
        console.error('Erro ao editar usuário:', error);
        alert('❌ Erro ao editar usuário.');
    }
}

async function banUser(userId) {
    const user = allUsers.find(u => u.id === userId);
    if (!user) return;
    
    const confirm = window.confirm(`Tem certeza que deseja BANIR o usuário "${user.username}"?\n\nEsta ação não pode ser desfeita!`);
    if (!confirm) return;
    
    try {
        // Marcar como banido no Firebase
        await window.db.collection('users').doc(userId).update({
            banned: true,
            bannedAt: new Date(),
            bannedBy: 'admin'
        });
        
        alert('✅ Usuário banido com sucesso!');
        
        // Log da atividade
        logAdminActivity(`🚫 Admin baniu usuário: ${user.username}`);
        
        // Recarregar dados
        await loadAllUsers();
        
    } catch (error) {
        console.error('Erro ao banir usuário:', error);
        alert('❌ Erro ao banir usuário.');
    }
}

async function deleteMessage(messageId) {
    const message = allMessages.find(m => m.id === messageId);
    if (!message) return;
    
    const confirm = window.confirm(`Tem certeza que deseja EXCLUIR esta mensagem?\n\n"${message.message}"\n\nEsta ação não pode ser desfeita!`);
    if (!confirm) return;
    
    try {
        // Excluir do Firebase
        await window.db.collection('messages').doc(messageId).delete();
        
        alert('✅ Mensagem excluída com sucesso!');
        
        // Log da atividade
        logAdminActivity(`🗑️ Admin excluiu mensagem para ${message.targetUsername}`);
        
        // Recarregar dados
        await loadAllMessages();
        await loadDashboardData();
        
    } catch (error) {
        console.error('Erro ao excluir mensagem:', error);
        alert('❌ Erro ao excluir mensagem.');
    }
}

function viewMessage(messageId) {
    const message = allMessages.find(m => m.id === messageId);
    if (!message) return;
    
    const msgDate = message.timestamp?.toDate ? message.timestamp.toDate() : new Date(message.timestamp);
    
    alert(`📩 MENSAGEM COMPLETA\n\n` +
          `Para: @${message.targetUsername}\n` +
          `Data: ${msgDate.toLocaleString('pt-BR')}\n` +
          `Pistas Reveladas: ${message.revealed ? 'Sim' : 'Não'}\n\n` +
          `Mensagem:\n"${message.message}"\n\n` +
          `${message.revealed ? `PISTAS:\n` +
            `🕐 Horário: ${message.clues?.timeClue || 'N/A'}\n` +
            `📱 Dispositivo: ${message.clues?.deviceClue || 'N/A'}\n` +
            `🌍 Local: ${message.clues?.locationClue || 'N/A'}` : ''}`);
}

// 🔄 TEMPO REAL
function startRealTimeListeners() {
    console.log('🔄 Iniciando listeners em tempo real...');
    
    // Listener para usuários
    if (typeof window.db !== 'undefined') {
        const usersListener = window.db.collection('users').onSnapshot((snapshot) => {
            console.log('🔄 Usuários atualizados em tempo real');
            loadAllUsers();
            loadDashboardData();
        });
        realTimeListeners.push(usersListener);
        
        // Listener para mensagens
        const messagesListener = window.db.collection('messages').onSnapshot((snapshot) => {
            console.log('🔄 Mensagens atualizadas em tempo real');
            loadAllMessages();
            loadDashboardData();
            loadRecentActivity();
        });
        realTimeListeners.push(messagesListener);
    }
}

function stopRealTimeListeners() {
    console.log('🛑 Parando listeners em tempo real...');
    realTimeListeners.forEach(listener => {
        if (typeof listener === 'function') {
            listener();
        }
    });
    realTimeListeners = [];
}

// 🧭 NAVEGAÇÃO
function switchAdminSection(sectionName) {
    // Atualizar botões de navegação
    document.querySelectorAll('.admin-nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');
    
    // Mostrar seção correspondente
    document.querySelectorAll('.admin-section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(`admin-${sectionName}`).classList.add('active');
    
    // Carregar dados específicos da seção
    switch (sectionName) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'users':
            loadAllUsers();
            break;
        case 'messages':
            loadAllMessages();
            break;
        case 'credits':
            loadCreditStats();
            break;
    }
}

async function loadCreditStats() {
    try {
        const stats = await getSystemStats();
        
        updateElement('totalCreditsCirculation', stats.totalCredits);
        updateElement('creditsSpentToday', '0'); // Implementar se necessário
        updateElement('creditsPurchasedToday', '0'); // Implementar se necessário
        
        // Top usuários por créditos
        const topUsers = allUsers
            .sort((a, b) => (b.credits || 0) - (a.credits || 0))
            .slice(0, 5);
        
        const container = document.getElementById('topCreditUsers');
        if (container) {
            container.innerHTML = topUsers.map((user, index) => `
                <div class="admin-top-user">
                    <span class="admin-top-user-rank">${index + 1}</span>
                    <span class="admin-top-user-name">${user.username}</span>
                    <span class="admin-top-user-credits">${user.credits || 0}</span>
                </div>
            `).join('');
        }
        
    } catch (error) {
        console.error('Erro ao carregar estatísticas de créditos:', error);
    }
}

// 🔄 FUNÇÕES DE ATUALIZAÇÃO
async function refreshDashboard() {
    await loadDashboardData();
    logAdminActivity('🔄 Admin atualizou o dashboard');
}

async function refreshUsers() {
    await loadAllUsers();
    logAdminActivity('🔄 Admin atualizou lista de usuários');
}

async function refreshMessages() {
    await loadAllMessages();
    logAdminActivity('🔄 Admin atualizou lista de mensagens');
}

// 📝 LOG DE ATIVIDADES
function logAdminActivity(activity) {
    const timestamp = new Date().toLocaleString('pt-BR');
    console.log(`📝 [${timestamp}] ${activity}`);
    
    // Salvar no localStorage para histórico
    const activities = JSON.parse(localStorage.getItem('adminActivities') || '[]');
    activities.unshift({
        activity,
        timestamp: new Date(),
        admin: localStorage.getItem('adminUser') || 'admin'
    });
    
    // Manter apenas os últimos 100 registros
    if (activities.length > 100) {
        activities.splice(100);
    }
    
    localStorage.setItem('adminActivities', JSON.stringify(activities));
}

// 🛠️ FUNÇÕES AUXILIARES
function updateElement(elementId, content) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = content;
    }
}

function formatTimeAgo(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Agora';
    if (diffMins < 60) return `${diffMins}m atrás`;
    if (diffHours < 24) return `${diffHours}h atrás`;
    if (diffDays < 7) return `${diffDays}d atrás`;
    return date.toLocaleDateString('pt-BR');
}

// Funções globais para compatibilidade
window.showAddCreditsModal = showAddCreditsModal;
window.hideAddCreditsModal = hideAddCreditsModal;
window.addCreditsToUser = addCreditsToUser;
window.addCreditsToUserAdmin = addCreditsToUserAdmin;
window.editUser = editUser;
window.banUser = banUser;
window.deleteMessage = deleteMessage;
window.viewMessage = viewMessage;
window.refreshDashboard = refreshDashboard;
window.refreshUsers = refreshUsers;
window.refreshMessages = refreshMessages;

console.log('👑 Script do painel admin carregado com sucesso!');
