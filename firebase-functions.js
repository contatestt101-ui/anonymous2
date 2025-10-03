// 🔥 FUNÇÕES DO FIREBASE - VERSÃO COMPLETA E FUNCIONAL

import { 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signOut,
    onAuthStateChanged 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';

import { 
    doc, 
    setDoc, 
    getDoc, 
    getDocs,
    addDoc, 
    updateDoc,
    deleteDoc,
    collection, 
    query, 
    where, 
    orderBy, 
    onSnapshot,
    serverTimestamp 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// 👤 CRIAR CONTA DE USUÁRIO
window.createUserAccount = async function(username, email, password ) {
    try {
        console.log('🔥 Criando conta:', username, email);
        
        // Verificar se username já existe
        const usersRef = collection(window.db, 'users');
        const usernameQuery = query(usersRef, where('username', '==', username));
        const usernameSnapshot = await getDocs(usernameQuery);
        
        if (!usernameSnapshot.empty) {
            return { success: false, error: 'Nome de usuário já existe' };
        }
        
        // Criar usuário no Authentication
        const userCredential = await createUserWithEmailAndPassword(window.auth, email, password);
        const user = userCredential.user;
        
        // Salvar dados no Firestore
        const userData = {
            username: username,
            email: email,
            credits: 0,
            createdAt: serverTimestamp(),
            lastLogin: serverTimestamp()
        };
        
        await setDoc(doc(window.db, 'users', user.uid), userData);
        
        console.log('✅ Conta criada com sucesso!');
        return { success: true, user: user };
        
    } catch (error) {
        console.error('❌ Erro ao criar conta:', error);
        return { success: false, error: error.code || error.message };
    }
};

// 🔐 FAZER LOGIN
window.loginUser = async function(email, password) {
    try {
        console.log('🔐 Fazendo login:', email);
        
        const userCredential = await signInWithEmailAndPassword(window.auth, email, password);
        const user = userCredential.user;
        
        // Atualizar último login
        await updateDoc(doc(window.db, 'users', user.uid), {
            lastLogin: serverTimestamp()
        });
        
        console.log('✅ Login realizado com sucesso!');
        return { success: true, user: user };
        
    } catch (error) {
        console.error('❌ Erro no login:', error);
        return { success: false, error: error.code || error.message };
    }
};

// 🚪 FAZER LOGOUT
window.logoutUser = async function() {
    try {
        await signOut(window.auth);
        console.log('✅ Logout realizado com sucesso!');
        return { success: true };
        
    } catch (error) {
        console.error('❌ Erro no logout:', error);
        return { success: false, error: error.message };
    }
};

// 👤 BUSCAR DADOS DO USUÁRIO
window.getUserData = async function(userId) {
    try {
        console.log('👤 Buscando dados do usuário:', userId);
        
        const userDoc = await getDoc(doc(window.db, 'users', userId));
        
        if (userDoc.exists()) {
            const userData = userDoc.data();
            console.log('✅ Dados do usuário encontrados:', userData);
            return { success: true, user: { id: userDoc.id, ...userData } };
        } else {
            return { success: false, error: 'Usuário não encontrado' };
        }
        
    } catch (error) {
        console.error('❌ Erro ao buscar usuário:', error);
        return { success: false, error: error.message };
    }
};

// 💬 ENVIAR MENSAGEM ANÔNIMA
window.sendAnonymousMessage = async function(targetUsername, message) {
    try {
        console.log('💬 Enviando mensagem para:', targetUsername);
        
        // Buscar usuário pelo username
        const usersRef = collection(window.db, 'users');
        const userQuery = query(usersRef, where('username', '==', targetUsername));
        const userSnapshot = await getDocs(userQuery);
        
        if (userSnapshot.empty) {
            return { success: false, error: 'Usuário não encontrado' };
        }
        
        const targetUser = userSnapshot.docs[0];
        const targetUserId = targetUser.id;
        
        // Criar mensagem
        const messageData = {
            targetUserId: targetUserId,
            targetUsername: targetUsername,
            message: message,
            timestamp: serverTimestamp(),
            revealed: false,
            clues: {
                timeClue: new Date().toLocaleTimeString('pt-BR'),
                deviceClue: navigator.userAgent.includes('Mobile') ? 'Dispositivo móvel' : 'Computador',
                locationClue: 'Brasil'
            }
        };
        
        await addDoc(collection(window.db, 'messages'), messageData);
        
        console.log('✅ Mensagem enviada com sucesso!');
        return { success: true };
        
    } catch (error) {
        console.error('❌ Erro ao enviar mensagem:', error);
        return { success: false, error: error.message };
    }
};

// 📬 BUSCAR MENSAGENS DO USUÁRIO
window.getUserMessages = async function(userId) {
    try {
        console.log('📬 Buscando mensagens do usuário:', userId);
        
        const messagesRef = collection(window.db, 'messages');
        const messagesQuery = query(
            messagesRef, 
            where('targetUserId', '==', userId),
            orderBy('timestamp', 'desc')
        );
        
        const messagesSnapshot = await getDocs(messagesQuery);
        const messages = [];
        
        messagesSnapshot.forEach((doc) => {
            messages.push({ id: doc.id, ...doc.data() });
        });
        
        console.log('✅ Mensagens encontradas:', messages.length);
        return { success: true, messages: messages };
        
    } catch (error) {
        console.error('❌ Erro ao buscar mensagens:', error);
        return { success: false, error: error.message };
    }
};

// 🔍 REVELAR PISTAS DA MENSAGEM
window.revealMessageClues = async function(messageId, userId) {
    try {
        console.log('🔍 Revelando pistas da mensagem:', messageId);
        
        // Buscar dados do usuário
        const userResult = await window.getUserData(userId);
        if (!userResult.success) {
            return { success: false, error: 'Usuário não encontrado' };
        }
        
        const user = userResult.user;
        
        // Verificar se tem créditos suficientes
        if (user.credits < 5) {
            return { success: false, error: 'Créditos insuficientes' };
        }
        
        // Descontar créditos
        await updateDoc(doc(window.db, 'users', userId), {
            credits: user.credits - 5
        });
        
        // Marcar mensagem como revelada
        await updateDoc(doc(window.db, 'messages', messageId), {
            revealed: true
        });
        
        console.log('✅ Pistas reveladas com sucesso!');
        return { success: true };
        
    } catch (error) {
        console.error('❌ Erro ao revelar pistas:', error);
        return { success: false, error: error.message };
    }
};

// 💰 ADICIONAR CRÉDITOS AO USUÁRIO
window.addCreditsToUser = async function(userId, amount) {
    try {
        console.log('💰 Adicionando créditos:', userId, amount);
        
        // Buscar usuário atual
        const userResult = await window.getUserData(userId);
        if (!userResult.success) {
            return { success: false, error: 'Usuário não encontrado' };
        }
        
        const currentCredits = userResult.user.credits || 0;
        const newCredits = currentCredits + amount;
        
        // Atualizar créditos
        await updateDoc(doc(window.db, 'users', userId), {
            credits: newCredits
        });
        
        console.log('✅ Créditos adicionados com sucesso!');
        return { success: true, newCredits: newCredits };
        
    } catch (error) {
        console.error('❌ Erro ao adicionar créditos:', error);
        return { success: false, error: error.message };
    }
};

// 👥 BUSCAR TODOS OS USUÁRIOS (ADMIN)
window.getAllUsers = async function() {
    try {
        console.log('👥 Buscando todos os usuários...');
        
        const usersRef = collection(window.db, 'users');
        const usersQuery = query(usersRef, orderBy('createdAt', 'desc'));
        const usersSnapshot = await getDocs(usersQuery);
        
        const users = [];
        usersSnapshot.forEach((doc) => {
            users.push({ id: doc.id, ...doc.data() });
        });
        
        console.log('✅ Usuários encontrados:', users.length);
        return { success: true, users: users };
        
    } catch (error) {
        console.error('❌ Erro ao buscar usuários:', error);
        return { success: false, error: error.message };
    }
};

// 💬 BUSCAR TODAS AS MENSAGENS (ADMIN)
window.getAllMessages = async function() {
    try {
        console.log('💬 Buscando todas as mensagens...');
        
        const messagesRef = collection(window.db, 'messages');
        const messagesQuery = query(messagesRef, orderBy('timestamp', 'desc'));
        const messagesSnapshot = await getDocs(messagesQuery);
        
        const messages = [];
        messagesSnapshot.forEach((doc) => {
            messages.push({ id: doc.id, ...doc.data() });
        });
        
        console.log('✅ Mensagens encontradas:', messages.length);
        return { success: true, messages: messages };
        
    } catch (error) {
        console.error('❌ Erro ao buscar mensagens:', error);
        return { success: false, error: error.message };
    }
};

// 🔄 VERIFICAR ESTADO DE AUTENTICAÇÃO
window.checkAuthState = function(callback) {
    onAuthStateChanged(window.auth, (user) => {
        if (user) {
            console.log('✅ Usuário logado:', user.uid);
            callback({ loggedIn: true, user: user });
        } else {
            console.log('❌ Usuário não logado');
            callback({ loggedIn: false, user: null });
        }
    });
};

// 🔄 ESCUTAR MENSAGENS EM TEMPO REAL
window.listenToUserMessages = function(userId, callback) {
    const messagesRef = collection(window.db, 'messages');
    const messagesQuery = query(
        messagesRef, 
        where('targetUserId', '==', userId),
        orderBy('timestamp', 'desc')
    );
    
    return onSnapshot(messagesQuery, (snapshot) => {
        const messages = [];
        snapshot.forEach((doc) => {
            messages.push({ id: doc.id, ...doc.data() });
        });
        
        console.log('🔄 Mensagens atualizadas em tempo real:', messages.length);
        callback(messages);
    });
};

console.log('🔥 Firebase Functions carregadas com sucesso!');
