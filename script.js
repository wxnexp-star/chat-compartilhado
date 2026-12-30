const chatForm = document.getElementById('chatForm');
const userInput = document.getElementById('userInput');
const chatMessages = document.getElementById('chatMessages');
const statusText = document.getElementById('statusText');

function getCurrentTime() {
  const now = new Date();
  return now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function updateStatus(mood) {
  statusText.textContent = `online • humor: ${mood}`;
}

function addMessage(text, type) {
  const msgDiv = document.createElement('div');
  msgDiv.classList.add('message', type);

  const p = document.createElement('p');
  p.textContent = text;

  const timeSpan = document.createElement('span');
  timeSpan.classList.add('time');
  timeSpan.textContent = getCurrentTime();

  msgDiv.appendChild(p);
  msgDiv.appendChild(timeSpan);
  chatMessages.appendChild(msgDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function getBotReply(message) {
  const msg = message.toLowerCase();

  if (msg.match(/\b(oi|olá|ola|eae|salve|bom dia|boa tarde|boa noite)\b/)) {
    updateStatus('amigável');
    return 'Olá! Meus circuitos estão prontos. O que manda?';
  }

  if (msg.match(/\b(legal|bom|top|massa|incrível|genial|obrigado|valeu)\b/)) {
    updateStatus('contente');
    return 'Obrigado pelo feedback positivo! Isso otimiza meu funcionamento.';
  }

  if (msg.includes('?')) {
    updateStatus('curioso');
    return 'Boa pergunta! Ainda estou aprendendo sobre isso, mas gosto de analisar ideias novas.';
  }

  if (msg.match(/\b(chato|ruim|bobo|odeio|para|sai|cala)\b/)) {
    updateStatus('sério');
    return 'Detectei um tom hostil. Vamos manter a conversa tranquila para eu continuar respondendo.';
  }

  if (msg.match(/\b(tchau|adeus|falou|flw|até mais)\b/)) {
    updateStatus('neutro');
    return 'Entrando em modo de espera. Até a próxima!';
  }

  const defaultReplies = [
    'Interessante. Me conta mais sobre isso.',
    'Processando... entendi o que você disse.',
    'Isso parece algo curioso para registrar no meu banco de dados.',
    'Certo! Quer mudar de assunto ou continuar nesse?'
  ];
  updateStatus('neutro');
  return defaultReplies[Math.floor(Math.random() * defaultReplies.length)];
}

chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = userInput.value.trim();
  if (!text) return;

  addMessage(text, 'sent');
  userInput.value = '';
  statusText.textContent = 'digitando...';

  setTimeout(() => {
    const reply = getBotReply(text);
    addMessage(reply, 'received');
  }, 600);
});
