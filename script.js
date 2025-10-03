// Dados de exemplo para pistas aleatórias
const RANDOM_NAMES = ['João', 'Maria', 'Pedro', 'Ana', 'Carlos', 'Juliana', 'Lucas', 'Fernanda', 'Thiago', 'Camila', 'Rafael', 'Beatriz', 'Gabriel', 'Larissa', 'Felipe'];
const RANDOM_CITIES = ['São Paulo', 'Rio de Janeiro', 'Belo Horizonte', 'Brasília', 'Salvador', 'Curitiba', 'Fortaleza', 'Recife', 'Porto Alegre', 'Florianópolis', 'Manaus', 'Belém', 'Goiânia', 'Vitória', 'Natal'];
const RANDOM_STATES = ['SP', 'RJ', 'MG', 'DF', 'BA', 'PR', 'CE', 'PE', 'RS', 'SC', 'AM', 'PA', 'GO', 'ES', 'RN'];
const RANDOM_PROBABILITIES = ['baixa', 'média', 'alta'];

// Links do Mercado Pago
const MERCADO_PAGO_LINKS = {
    1: 'https://mpago.la/2gePyXg',
    5: 'https://mpago.la/1HGn5Yp',
    12: 'https://mpago.la/2gt3DVj',
    30: 'https://mpago.la/2nPzotM',
    120: 'https://mpago.la/2c7Jtp9'
};

// Utilitários para localStorage
const Storage = {
    getUsers: () => JSON.parse(localStorage.getItem('users') || '{}'),
    setUsers: (users) => localStorage.setItem('users', JSON.stringify(users)),
    
    getMessages: () => JSON.parse(localStorage.getItem('messages') || '[]'),
    setMessages: (messages) => localStorage.setItem('messages', JSON.stringify(messages)),
    
    getCurrentUser: () => localStorage.getItem('currentUser'),
    setCurrentUser: (username) => localStorage.setItem('currentUser', username),
    
    clearCurrentUser: () => localStorage.removeItem('currentUser')
};

// Utilitários gerais
const Utils = {
    getRandomItem: (array) => array[Math.floor(Math.random() * array.length)],
    
    formatDate: (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleString('pt-BR');
    },
    
    generateClues: () => ({
        name: Utils.getRandomItem(RANDOM_NAMES),
        city: Utils.getRandomItem(RANDOM_CITIES),
        state: Utils.getRandomItem(RANDOM_STATES),
        probability: Utils.getRandomItem(RANDOM_PROBABILITIES)
    }),
    
    showError: (message, elementId = 'error') => {
        const errorEl = document.getElementById(elementId);
        if (errorEl) {
            errorEl.textContent = message;
            errorEl.style.display = 'block';
            setTimeout(() => errorEl.style.display = 'none', 5000);
        }
    },
    
    showSuccess: (message, elementId = 'success') => {
        const successEl = document.getElementById(elementId);
        if (successEl) {
            successEl.textContent = message;
            successEl.style.display = 'block';
            setTimeout(() => successEl.style.display = 'none', 3000);
        }
    },
    
    copyToClipboard: async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (err) {
            // Fallback para navegadores mais antigos
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            return true;
        }
    },
    
    getUrlParams: () => {
        const params = new URLSearchParams(window.location.search);
        return Object.fromEntries(params.entries());
    }
};

// Sistema de autenticação
const Auth = {
    register: (username, password, confirmPassword) => {
        if (!username || !password || !confirmPassword) {
            throw new Error('Todos os campos são obrigatórios');
        }
        
        if (password !== confirmPassword) {
            throw new Error('As senhas não coincidem');
        }
        
        if (username.length < 3) {
            throw new Error('Nome de usuário deve ter pelo menos 3 caracteres');
        }
        
        if (password.length < 6) {
            throw new Error('Senha deve ter pelo menos 6 caracteres');
        }
        
        const users = Storage.getUsers();
        
        if (users[username]) {
            throw new Error('Nome de usuário já existe');
        }
        
        users[username] = {
            password: password,
            credits: 0,
            createdAt: new Date().toISOString(),
            banned: false
        };
        
        Storage.setUsers(users);
        Storage.setCurrentUser(username);
        
        return true;
    },
    
    login: (username, password) => {
        if (!username || !password) {
            throw new Error('Todos os campos são obrigatórios');
        }
        
        const users = Storage.getUsers();
        const user = users[username];
        
        if (!user) {
            throw new Error('Usuário não encontrado');
        }
        
        if (user.banned) {
            throw new Error('Usuário banido');
        }
        
        if (user.password !== password) {
            throw new Error('Senha incorreta');
        }
        
        Storage.setCurrentUser(username);
        return true;
    },
    
    logout: () => {
        Storage.clearCurrentUser();
    },
    
    getCurrentUser: () => {
        const username = Storage.getCurrentUser();
        if (!username) return null;
        
        const users = Storage.getUsers();
        return users[username] ? { username, ...users[username] } : null;
    }
};

// Sistema de mensagens
const Messages = {
    send: (to, text) => {
        if (!to || !text) {
            throw new Error('Destinatário e mensagem são obrigatórios');
        }
        
        if (text.length > 500) {
            throw new Error('Mensagem deve ter no máximo 500 caracteres');
        }
        
        const users = Storage.getUsers();
        if (!users[to]) {
            throw new Error('Usuário destinatário não encontrado');
        }
        
        const messages = Storage.getMessages();
        const newMessage = {
            to: to,
            text: text.trim(),
            timestamp: Date.now(),
            cluesRevealed: false,
            clues: null
        };
        
        messages.push(newMessage);
        Storage.setMessages(messages);
        
        return newMessage;
    },
    
    getMessagesForUser: (username) => {
        const messages = Storage.getMessages();
        return messages.filter(msg => msg.to === username);
    },
    
    revealClues: (messageIndex, username) => {
        const user = Auth.getCurrentUser();
        if (!user || user.username !== username) {
            throw new Error('Não autorizado');
        }
        
        if (user.credits < 5) {
            throw new Error('Créditos insuficientes. Você precisa de 5 créditos para revelar pistas.');
        }
        
        const messages = Storage.getMessages();
        const userMessages = messages.filter(msg => msg.to === username);
        
        if (messageIndex >= userMessages.length) {
            throw new Error('Mensagem não encontrada');
        }
        
        const message = userMessages[messageIndex];
        if (message.cluesRevealed) {
            return message.clues;
        }
        
        // Debitar créditos
        const users = Storage.getUsers();
        users[username].credits -= 5;
        Storage.setUsers(users);
        
        // Gerar e salvar pistas
        const clues = Utils.generateClues();
        message.cluesRevealed = true;
        message.clues = clues;
        
        Storage.setMessages(messages);
        
        return clues;
    }
};

// Sistema de créditos
const Credits = {
    addCredits: (username, amount) => {
        const users = Storage.getUsers();
        if (!users[username]) {
            throw new Error('Usuário não encontrado');
        }
        
        users[username].credits += amount;
        Storage.setUsers(users);
        
        return users[username].credits;
    },
    
    getCredits: (username) => {
        const users = Storage.getUsers();
        return users[username] ? users[username].credits : 0;
    }
};

// Sistema de modais
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }
}

function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

// Funções específicas para cada página
function initRegisterPage() {
    const form = document.getElementById('registerForm');
    if (!form) return;
    
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const username = document.getElementById('regUsername').value.trim();
        const password = document.getElementById('regPassword').value;
        const confirmPassword = document.getElementById('regConfirmPassword').value;
        
        try {
            Auth.register(username, password, confirmPassword);
            Utils.showSuccess('Conta criada com sucesso! Redirecionando...', 'regSuccess');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1500);
        } catch (error) {
            Utils.showError(error.message, 'regError');
        }
    });
}

function initLoginPage() {
    const form = document.getElementById('loginForm');
    if (!form) return;
    
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value;
        
        try {
            Auth.login(username, password);
            Utils.showSuccess('Login realizado com sucesso! Redirecionando...', 'loginSuccess');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1500);
        } catch (error) {
            Utils.showError(error.message, 'loginError');
        }
    });
}

function initDashboard() {
    const user = Auth.getCurrentUser();
    if (!user) {
        window.location.href = 'index.html';
        return;
    }
    
    // Atualizar informações do usuário
    const usernameEl = document.getElementById('dashUsername');
    const creditsEl = document.getElementById('dashCredits');
    
    if (usernameEl) usernameEl.textContent = `@${user.username}`;
    if (creditsEl) creditsEl.textContent = user.credits;
    
    // Gerar e exibir link
    const linkEl = document.getElementById('userLink');
    if (linkEl) {
        const userLink = `${window.location.origin}${window.location.pathname.replace('dashboard.html', '')}mensagens.html?user=${user.username}`;
        linkEl.textContent = userLink;
    }
    
    // Botão copiar link
    const copyBtn = document.getElementById('copyLink');
    if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
            const userLink = linkEl.textContent;
            try {
                await Utils.copyToClipboard(userLink);
                Utils.showSuccess('Link copiado para a área de transferência!', 'dashSuccess');
            } catch (error) {
                Utils.showError('Erro ao copiar link', 'dashError');
            }
        });
    }
    
    // Botão logout
    const logoutBtn = document.getElementById('logout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            Auth.logout();
            window.location.href = 'index.html';
        });
    }
    
    // Carregar mensagens
    loadMessages();
    
    // Inicializar modal de créditos
    initCreditsModal();
}

function loadMessages() {
    const user = Auth.getCurrentUser();
    const messages = Messages.getMessagesForUser(user.username);
    const container = document.getElementById('messagesContainer');
    
    if (!container) return;
    
    if (messages.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">📭</span>
                <p>Nenhuma mensagem ainda</p>
                <p style="font-size: 0.8rem; margin-top: 8px;">Compartilhe seu link para começar a receber mensagens anônimas!</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = messages.map((msg, index) => `
        <div class="message-card">
            <div class="message-text">${msg.text}</div>
            <div class="message-meta">
                <span>${Utils.formatDate(msg.timestamp)}</span>
                ${msg.cluesRevealed ? 
                    '<span class="badge">✨ Pistas Reveladas</span>' : 
                    ''
                }
            </div>
            <div style="margin-top: 12px;">
                ${msg.cluesRevealed ? 
                    `<button class="btn btn-secondary" onclick="showClues(${index})">👁️ Ver Pistas Novamente</button>` :
                    `<button class="btn btn-primary" onclick="revealClues(${index})">✨ Revelar Pistas (5 créditos)</button>`
                }
            </div>
        </div>
    `).join('');
}

function revealClues(messageIndex) {
    const user = Auth.getCurrentUser();
    
    try {
        const clues = Messages.revealClues(messageIndex, user.username);
        showCluesModal(clues);
        
        // Atualizar créditos na tela
        const creditsEl = document.getElementById('dashCredits');
        if (creditsEl) {
            creditsEl.textContent = Credits.getCredits(user.username);
        }
        
        // Recarregar mensagens
        loadMessages();
        
    } catch (error) {
        Utils.showError(error.message, 'dashError');
    }
}

function showClues(messageIndex) {
    const user = Auth.getCurrentUser();
    const messages = Messages.getMessagesForUser(user.username);
    const message = messages[messageIndex];
    
    if (message && message.clues) {
        showCluesModal(message.clues);
    }
}

function showCluesModal(clues) {
    const content = document.getElementById('cluesContent');
    
    if (!content) return;
    
    content.innerHTML = `
        <div style="text-align: center; margin-bottom: 20px;">
            <div style="font-size: 3rem; margin-bottom: 16px;">🎭</div>
            <h3 style="color: var(--gold); margin-bottom: 8px;">Pistas Reveladas</h3>
            <p style="color: var(--gray); font-size: 0.9rem;">Informações sobre quem enviou a mensagem</p>
        </div>
        
        <div style="background: var(--black); border-radius: 12px; padding: 20px; margin-bottom: 20px;">
            <div style="margin-bottom: 16px;">
                <strong style="color: var(--gold);">Primeiro Nome Provável:</strong>
                <div style="color: var(--white); font-size: 1.1rem; margin-top: 4px;">${clues.name}</div>
            </div>
            
            <div style="margin-bottom: 16px;">
                <strong style="color: var(--gold);">Cidade:</strong>
                <div style="color: var(--white); font-size: 1.1rem; margin-top: 4px;">${clues.city}</div>
            </div>
            
            <div style="margin-bottom: 16px;">
                <strong style="color: var(--gold);">Estado:</strong>
                <div style="color: var(--white); font-size: 1.1rem; margin-top: 4px;">${clues.state}</div>
            </div>
            
            <div>
                <strong style="color: var(--gold);">Probabilidade:</strong>
                <div style="color: var(--white); font-size: 1.1rem; margin-top: 4px; text-transform: uppercase;">${clues.probability}</div>
            </div>
        </div>
        
        <button class="btn btn-primary" onclick="hideModal('cluesModal')" style="width: 100%;">Entendi</button>
    `;
    
    showModal('cluesModal');
}

function initCreditsModal() {
    const plans = [
        { credits: 1, price: 'R$ 5,00', link: MERCADO_PAGO_LINKS[1] },
        { credits: 5, price: 'R$ 25,00', link: MERCADO_PAGO_LINKS[5], popular: true },
        { credits: 12, price: 'R$ 60,00', link: MERCADO_PAGO_LINKS[12] },
        { credits: 30, price: 'R$ 150,00', link: MERCADO_PAGO_LINKS[30] },
        { credits: 120, price: 'R$ 600,00', link: MERCADO_PAGO_LINKS[120], bestValue: true }
    ];
    
    const plansContainer = document.getElementById('plansContainer');
    if (!plansContainer) return;
    
    plansContainer.innerHTML = plans.map(plan => `
        <div class="plan-card ${plan.popular ? 'popular' : ''}">
            ${plan.popular ? '<div class="plan-badge">POPULAR</div>' : ''}
            ${plan.bestValue ? '<div class="plan-badge">MELHOR VALOR</div>' : ''}
            <div class="plan-credits">${plan.credits} Crédito${plan.credits > 1 ? 's' : ''}</div>
            <div class="plan-price">${plan.price}</div>
            <button class="btn btn-primary" onclick="window.open('${plan.link}', '_blank')" style="width: 100%;">
                Comprar
            </button>
        </div>
    `).join('');
}

function initMessagePage() {
    const params = Utils.getUrlParams();
    const targetUser = params.user;
    
    if (!targetUser) {
        document.body.innerHTML = `
            <div class="phone-frame">
                <div class="container">
                    <div style="text-align: center; padding: 40px 20px;">
                        <h2 style="color: var(--gold); margin-bottom: 16px;">Link Inválido</h2>
                        <p>Este link não é válido</p>
                        <a href="index.html" class="btn btn-primary" style="margin-top: 20px; display: inline-block;">Voltar ao Início</a>
                    </div>
                </div>
            </div>
        `;
        return;
    }
    
    // Verificar se usuário existe
    const users = Storage.getUsers();
    if (!users[targetUser]) {
        document.body.innerHTML = `
            <div class="phone-frame">
                <div class="container">
                    <div style="text-align: center; padding: 40px 20px;">
                        <h2 style="color: var(--gold); margin-bottom: 16px;">Usuário não encontrado</h2>
                        <p>O usuário @${targetUser} não existe</p>
                        <a href="index.html" class="btn btn-primary" style="margin-top: 20px; display: inline-block;">Voltar ao Início</a>
                    </div>
                </div>
            </div>
        `;
        return;
    }
    
    // Atualizar interface
    const targetUserEl = document.getElementById('targetUser');
    if (targetUserEl) {
        targetUserEl.textContent = `@${targetUser}`;
    }
    
    // Contador de caracteres
    const textarea = document.getElementById('messageText');
    const counter = document.getElementById('charCounter');
    
    if (textarea && counter) {
        textarea.addEventListener('input', () => {
            const length = textarea.value.length;
            counter.textContent = `${length}/500`;
            
            if (length > 500) {
                counter.style.color = '#ff4444';
            } else if (length > 450) {
                counter.style.color = '#FFA500';
            } else {
                counter.style.color = 'var(--gray)';
            }
        });
    }
    
    // Formulário de envio
    const form = document.getElementById('messageForm');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const text = textarea.value.trim();
            
            if (!text) {
                Utils.showError('Digite uma mensagem', 'msgError');
                return;
            }
            
            try {
                Messages.send(targetUser, text);
                showModal('successModal');
                
                // Limpar formulário
                textarea.value = '';
                counter.textContent = '0/500';
                counter.style.color = 'var(--gray)';
            } catch (error) {
                Utils.showError(error.message, 'msgError');
            }
        });
    }
}

function initAdminPage() {
    // Verificar login admin
    const adminLoggedIn = localStorage.getItem('adminLoggedIn');
    
    if (!adminLoggedIn) {
        showAdminLogin();
        return;
    }
    
    showAdminDashboard();
}

function showAdminLogin() {
    const container = document.querySelector('.container');
    if (!container) return;
    
    container.innerHTML = `
        <div class="header">
            <h1 class="logo">Admin</h1>
            <p class="subtitle">Painel Administrativo</p>
        </div>
        
        <div class="form-container">
            <form id="adminLoginForm">
                <div class="form-group">
                    <label class="form-label">Usuário</label>
                    <input type="text" id="adminUser" class="form-input" required>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Senha</label>
                    <input type="password" id="adminPass" class="form-input" required>
                </div>
                
                <div style="background: #2a0000; border: 1px solid #ff4444; border-radius: 8px; padding: 12px; margin-bottom: 20px;">
                    <p style="color: #ff4444; font-size: 0.8rem; text-align: center;">
                        ⚠️ Usuário: admin | Senha: admin123
                    </p>
                </div>
                
                <button type="submit" class="btn btn-primary" style="width: 100%;">Entrar</button>
                
                <div id="adminError" class="error"></div>
            </form>
        </div>
    `;
    
    const form = document.getElementById('adminLoginForm');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const user = document.getElementById('adminUser').value;
            const pass = document.getElementById('adminPass').value;
            
            if (user === 'admin' && pass === 'admin123') {
                localStorage.setItem('adminLoggedIn', 'true');
                showAdminDashboard();
            } else {
                Utils.showError('Credenciais inválidas', 'adminError');
            }
        });
    }
}

function showAdminDashboard() {
    const container = document.querySelector('.container');
    if (!container) return;
    
    container.innerHTML = `
        <div class="header">
            <h1 class="logo">Admin Panel</h1>
            <button class="btn btn-secondary" onclick="adminLogout()" style="margin-bottom: 20px;">Sair</button>
        </div>
        
        <div class="admin-tabs" style="display: flex; margin-bottom: 20px; background: var(--dark-gray); border-radius: 8px; padding: 4px;">
            <button class="tab-btn active" onclick="showTab('users')" style="flex: 1; padding: 8px 12px; background: var(--gold); color: var(--black); border: none; border-radius: 4px; cursor: pointer;">Usuários</button>
            <button class="tab-btn" onclick="showTab('messages')" style="flex: 1; padding: 8px 12px; background: transparent; color: var(--gray); border: none; border-radius: 4px; cursor: pointer;">Mensagens</button>
            <button class="tab-btn" onclick="showTab('stats')" style="flex: 1; padding: 8px 12px; background: transparent; color: var(--gray); border: none; border-radius: 4px; cursor: pointer;">Stats</button>
        </div>
        
        <div id="tabContent"></div>
    `;
    
    showTab('users');
}

function showTab(tab) {
    // Atualizar botões
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.style.background = 'transparent';
        btn.style.color = 'var(--gray)';
    });
    event.target.style.background = 'var(--gold)';
    event.target.style.color = 'var(--black)';
    
    const content = document.getElementById('tabContent');
    
    switch(tab) {
        case 'users':
            showUsersTab(content);
            break;
        case 'messages':
            showMessagesTab(content);
            break;
        case 'stats':
            showStatsTab(content);
            break;
    }
}

function showUsersTab(content) {
    const users = Storage.getUsers();
    const userList = Object.entries(users);
    
    content.innerHTML = `
        <div style="background: var(--dark-gray); border-radius: 8px; overflow: hidden;">
            <div style="display: grid; grid-template-columns: 1fr 60px 60px 80px; gap: 8px; padding: 8px; background: var(--darker-gray); color: var(--gold); font-weight: 600; font-size: 0.8rem;">
                <div>Usuário</div>
                <div>Créd.</div>
                <div>Status</div>
                <div>Ações</div>
            </div>
            ${userList.map(([username, user]) => `
                <div style="display: grid; grid-template-columns: 1fr 60px 60px 80px; gap: 8px; padding: 8px; border-bottom: 1px solid var(--darker-gray); font-size: 0.8rem;">
                    <div>@${username}</div>
                    <div>${user.credits}</div>
                    <div>${user.banned ? '🚫' : '✅'}</div>
                    <div>
                        <button onclick="editUserCredits('${username}')" style="background: var(--gold); color: var(--black); border: none; padding: 2px 6px; border-radius: 4px; font-size: 0.7rem; margin-right: 2px;">💰</button>
                        <button onclick="toggleUserBan('${username}')" style="background: ${user.banned ? '#44ff44' : '#ff4444'}; color: var(--black); border: none; padding: 2px 6px; border-radius: 4px; font-size: 0.7rem;">${user.banned ? '✅' : '🚫'}</button>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function showMessagesTab(content) {
    const messages = Storage.getMessages();
    
    content.innerHTML = `
        <div style="background: var(--dark-gray); border-radius: 8px; overflow: hidden;">
            <div style="display: grid; grid-template-columns: 80px 1fr 80px 60px; gap: 8px; padding: 8px; background: var(--darker-gray); color: var(--gold); font-weight: 600; font-size: 0.8rem;">
                <div>Para</div>
                <div>Mensagem</div>
                <div>Data</div>
                <div>Pistas</div>
            </div>
            ${messages.map(msg => `
                <div style="display: grid; grid-template-columns: 80px 1fr 80px 60px; gap: 8px; padding: 8px; border-bottom: 1px solid var(--darker-gray); font-size: 0.8rem;">
                    <div>@${msg.to}</div>
                    <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${msg.text}</div>
                    <div>${new Date(msg.timestamp).toLocaleDateString('pt-BR')}</div>
                    <div>${msg.cluesRevealed ? '✅' : '❌'}</div>
                </div>
            `).join('')}
        </div>
    `;
}

function showStatsTab(content) {
    const users = Storage.getUsers();
    const messages = Storage.getMessages();
    
    const totalUsers = Object.keys(users).length;
    const totalMessages = messages.length;
    const totalCredits = Object.values(users).reduce((sum, user) => sum + user.credits, 0);
    const totalCluesRevealed = messages.filter(msg => msg.cluesRevealed).length;
    const bannedUsers = Object.values(users).filter(user => user.banned).length;
    const totalValue = totalCredits * 5;
    
    content.innerHTML = `
        <div style="display: grid; gap: 16px;">
            <div style="background: var(--dark-gray); border-radius: 12px; padding: 16px; text-align: center;">
                <div style="font-size: 2rem; font-weight: 700; color: var(--gold); margin-bottom: 4px;">${totalUsers}</div>
                <div style="color: var(--gray); font-size: 0.9rem;">Usuários Cadastrados</div>
            </div>
            
            <div style="background: var(--dark-gray); border-radius: 12px; padding: 16px; text-align: center;">
                <div style="font-size: 2rem; font-weight: 700; color: var(--gold); margin-bottom: 4px;">${totalMessages}</div>
                <div style="color: var(--gray); font-size: 0.9rem;">Mensagens Enviadas</div>
            </div>
            
            <div style="background: var(--dark-gray); border-radius: 12px; padding: 16px; text-align: center;">
                <div style="font-size: 2rem; font-weight: 700; color: var(--gold); margin-bottom: 4px;">${totalCredits}</div>
                <div style="color: var(--gray); font-size: 0.9rem;">Total de Créditos</div>
            </div>
            
            <div style="background: var(--dark-gray); border-radius: 12px; padding: 16px; text-align: center;">
                <div style="font-size: 2rem; font-weight: 700; color: var(--gold); margin-bottom: 4px;">R$ ${totalValue.toFixed(2)}</div>
                <div style="color: var(--gray); font-size: 0.9rem;">Valor Total em Créditos</div>
            </div>
        </div>
    `;
}

function editUserCredits(username) {
    const users = Storage.getUsers();
    const currentCredits = users[username].credits;
    
    const newCredits = prompt(`Créditos atuais: ${currentCredits}\nDigite o novo valor:`, currentCredits);
    
    if (newCredits !== null && !isNaN(newCredits)) {
        users[username].credits = parseInt(newCredits);
        Storage.setUsers(users);
        showTab('users');
    }
}

function toggleUserBan(username) {
    const users = Storage.getUsers();
    users[username].banned = !users[username].banned;
    Storage.setUsers(users);
    showTab('users');
}

function adminLogout() {
    localStorage.removeItem('adminLoggedIn');
    window.location.href = 'index.html';
}

// Inicialização baseada na página atual
document.addEventListener('DOMContentLoaded', () => {
    const currentPage = window.location.pathname.split('/').pop();
    
    switch(currentPage) {
        case 'register.html':
            initRegisterPage();
            break;
        case 'login.html':
            initLoginPage();
            break;
        case 'dashboard.html':
            initDashboard();
            break;
        case 'mensagens.html':
            initMessagePage();
            break;
        case 'admin.html':
            initAdminPage();
            break;
    }
    
    // Event listeners globais
    
    // Fechar modais
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal') || e.target.classList.contains('close')) {
            const modal = e.target.closest('.modal');
            if (modal) {
                modal.style.display = 'none';
                document.body.style.overflow = 'auto';
            }
        }
    });
    
    // Fechar modal com ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const openModal = document.querySelector('.modal[style*="block"]');
            if (openModal) {
                openModal.style.display = 'none';
                document.body.style.overflow = 'auto';
            }
        }
    });
});
