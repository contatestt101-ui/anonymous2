// 🔥 FUNÇÕES DO FIREBASE PARA O SISTEMA ANONYMOUS

// Importar funções do Firebase
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';

import { 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  updateDoc, 
  query, 
  where, 
  orderBy,
  onSnapshot,
  setDoc,
  getDoc
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// 👤 FUNÇÕES DE USUÁRIO

// Criar conta de usuário
window.createUserAccount = async function(username, email, password) {
  try {
    console.log('🔥 Criando conta para:', username);
    
    // Criar usuário no Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Salvar dados do usuário no Firestore
    await setDoc(doc(db, 'users', user.uid), {
      username: username,
      email: email,
      credits: 0,
      createdAt: new Date(),
      messageLink: `mensagens.html?user=${username}`
    });
    
    console.log('✅ Conta criada com sucesso!');
    return { success: true, user: user };
    
  } catch (error) {
    console.error('❌ Erro ao criar conta:', error);
    return { success: false, error: error.message };
  }
};

// Fazer login
window.loginUser = async function(email, password) {
  try {
    console.log('🔥 Fazendo login...');
    
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Buscar dados do usuário
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const userData = userDoc.data();
    
    console.log('✅ Login realizado com sucesso!');
    return { success: true, user: user, userData: userData };
    
  } catch (error) {
    console.error('❌ Erro no login:', error);
    return { success: false, error: error.message };
  }
};

// Fazer logout
window.logoutUser = async function() {
  try {
    await signOut(auth);
    console.log('✅ Logout realizado com sucesso!');
    return { success: true };
  } catch (error) {
    console.error('❌ Erro no logout:', error);
    return { success: false, error: error.message };
  }
};

// 💬 FUNÇÕES DE MENSAGENS

// Enviar mensagem anônima
window.sendAnonymousMessage = async function(targetUsername, messageText) {
  try {
    console.log('🔥 Enviando mensagem para:', targetUsername);
    
    // Buscar usuário de destino
    const usersQuery = query(collection(db, 'users'), where('username', '==', targetUsername));
    const usersSnapshot = await getDocs(usersQuery);
    
    if (usersSnapshot.empty) {
      throw new Error('Usuário não encontrado');
    }
    
    const targetUser = usersSnapshot.docs[0];
    
    // Salvar mensagem
    await addDoc(collection(db, 'messages'), {
      targetUserId: targetUser.id,
      targetUsername: targetUsername,
      message: messageText,
      timestamp: new Date(),
      revealed: false,
      clues: {
        timeClue: new Date().toLocaleString('pt-BR'),
        deviceClue: navigator.userAgent.includes('Mobile') ? 'Celular' : 'Computador',
        locationClue: 'Brasil' // Pode ser melhorado com geolocalização
      }
    });
    
    console.log('✅ Mensagem enviada com sucesso!');
    return { success: true };
    
  } catch (error) {
    console.error('❌ Erro ao enviar mensagem:', error);
    return { success: false, error: error.message };
  }
};

// Buscar mensagens do usuário
window.getUserMessages = async function(userId) {
  try {
    console.log('🔥 Buscando mensagens do usuário:', userId);
    
    const messagesQuery = query(
      collection(db, 'messages'), 
      where('targetUserId', '==', userId),
      orderBy('timestamp', 'desc')
    );
    
    const messagesSnapshot = await getDocs(messagesQuery);
    const messages = [];
    
    messagesSnapshot.forEach((doc) => {
      messages.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    console.log('✅ Mensagens carregadas:', messages.length);
    return { success: true, messages: messages };
    
  } catch (error) {
    console.error('❌ Erro ao buscar mensagens:', error);
    return { success: false, error: error.message };
  }
};

// Revelar pistas da mensagem
window.revealMessageClues = async function(messageId, userId) {
  try {
    console.log('🔥 Revelando pistas da mensagem:', messageId);
    
    // Verificar se usuário tem créditos suficientes
    const userDoc = await getDoc(doc(db, 'users', userId));
    const userData = userDoc.data();
    
    if (userData.credits < 5) {
      throw new Error('Créditos insuficientes');
    }
    
    // Descontar créditos
    await updateDoc(doc(db, 'users', userId), {
      credits: userData.credits - 5
    });
    
    // Marcar mensagem como revelada
    await updateDoc(doc(db, 'messages', messageId), {
      revealed: true
    });
    
    console.log('✅ Pistas reveladas com sucesso!');
    return { success: true };
    
  } catch (error) {
    console.error('❌ Erro ao revelar pistas:', error);
    return { success: false, error: error.message };
  }
};

// 💰 FUNÇÕES DE CRÉDITOS

// Adicionar créditos ao usuário
window.addCreditsToUser = async function(userId, credits) {
  try {
    console.log('🔥 Adicionando créditos:', credits);
    
    const userDoc = await getDoc(doc(db, 'users', userId));
    const userData = userDoc.data();
    
    await updateDoc(doc(db, 'users', userId), {
      credits: userData.credits + credits
    });
    
    console.log('✅ Créditos adicionados com sucesso!');
    return { success: true };
    
  } catch (error) {
    console.error('❌ Erro ao adicionar créditos:', error);
    return { success: false, error: error.message };
  }
};

// 🔄 FUNÇÕES DE TEMPO REAL

// Escutar mensagens em tempo real
window.listenToUserMessages = function(userId, callback) {
  console.log('🔥 Iniciando escuta de mensagens em tempo real');
  
  const messagesQuery = query(
    collection(db, 'messages'), 
    where('targetUserId', '==', userId),
    orderBy('timestamp', 'desc')
  );
  
  return onSnapshot(messagesQuery, (snapshot) => {
    const messages = [];
    snapshot.forEach((doc) => {
      messages.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    console.log('🔄 Mensagens atualizadas em tempo real:', messages.length);
    callback(messages);
  });
};

// 👑 FUNÇÕES ADMINISTRATIVAS

// Buscar todos os usuários (admin)
window.getAllUsers = async function() {
  try {
    console.log('🔥 Buscando todos os usuários (admin)');
    
    const usersSnapshot = await getDocs(collection(db, 'users'));
    const users = [];
    
    usersSnapshot.forEach((doc) => {
      users.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    console.log('✅ Usuários carregados:', users.length);
    return { success: true, users: users };
    
  } catch (error) {
    console.error('❌ Erro ao buscar usuários:', error);
    return { success: false, error: error.message };
  }
};

// Buscar todas as mensagens (admin)
window.getAllMessages = async function() {
  try {
    console.log('🔥 Buscando todas as mensagens (admin)');
    
    const messagesSnapshot = await getDocs(
      query(collection(db, 'messages'), orderBy('timestamp', 'desc'))
    );
    const messages = [];
    
    messagesSnapshot.forEach((doc) => {
      messages.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    console.log('✅ Mensagens carregadas:', messages.length);
    return { success: true, messages: messages };
    
  } catch (error) {
    console.error('❌ Erro ao buscar mensagens:', error);
    return { success: false, error: error.message };
  }
};

// 🔐 MONITORAR ESTADO DE AUTENTICAÇÃO

// Verificar se usuário está logado
window.checkAuthState = function(callback) {
  onAuthStateChanged(auth, (user) => {
    if (user) {
      console.log('✅ Usuário logado:', user.email);
      callback({ loggedIn: true, user: user });
    } else {
      console.log('❌ Usuário não logado');
      callback({ loggedIn: false, user: null });
    }
  });
};

console.log('🔥 Funções do Firebase carregadas com sucesso!');
