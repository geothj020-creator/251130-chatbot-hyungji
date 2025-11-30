import './style.css'

// API Key 상태 확인
const API_KEY = import.meta.env.VITE_OPENAI_API_KEY;
let apiKeyStatus = 'checking'; // 'checking', 'valid', 'invalid', 'missing'

// 대화 기록을 저장할 배열
let chatHistory = [];

// API Key 유효성 검사
async function checkApiKey() {
  const statusElement = document.getElementById('api-status');
  
  if (!API_KEY) {
    apiKeyStatus = 'missing';
    statusElement.textContent = '❌ API Key가 설정되지 않았습니다';
    statusElement.className = 'api-status missing';
    return false;
  }

  try {
    // 간단한 테스트 요청으로 API Key 확인
    const response = await fetch('https://api.openai.com/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    if (response.ok) {
      apiKeyStatus = 'valid';
      statusElement.textContent = '✅ API Key가 정상적으로 작동합니다';
      statusElement.className = 'api-status valid';
      return true;
    } else {
      apiKeyStatus = 'invalid';
      statusElement.textContent = '❌ API Key가 유효하지 않습니다';
      statusElement.className = 'api-status invalid';
      return false;
    }
  } catch (error) {
    apiKeyStatus = 'invalid';
    statusElement.textContent = '❌ API Key 확인 중 오류가 발생했습니다';
    statusElement.className = 'api-status invalid';
    return false;
  }
}

// ChatGPT API 호출 함수
async function sendMessage(userMessage) {
  if (!API_KEY || apiKeyStatus !== 'valid') {
    return 'API Key가 설정되지 않았거나 유효하지 않습니다.';
  }

  // 사용자 메시지를 대화 기록에 추가
  chatHistory.push({
    role: 'user',
    content: userMessage
  });

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: '당신은 친절한 저녁 메뉴 추천 챗봇입니다. 사용자의 선호도와 상황을 고려하여 맛있고 다양한 저녁 메뉴를 추천해주세요. 대화 맥락을 유지하며 자연스럽게 대화하세요.'
          },
          ...chatHistory // 이전 대화 기록을 모두 포함
        ],
        temperature: 0.7,
        max_tokens: 500
      })
    });

    if (!response.ok) {
      throw new Error(`API 요청 실패: ${response.status}`);
    }

    const data = await response.json();
    const assistantMessage = data.choices[0].message.content;

    // 어시스턴트 응답을 대화 기록에 추가
    chatHistory.push({
      role: 'assistant',
      content: assistantMessage
    });

    return assistantMessage;
  } catch (error) {
    console.error('API 호출 오류:', error);
    return `오류가 발생했습니다: ${error.message}`;
  }
}

// 메시지 표시 함수
function displayMessage(role, content) {
  const chatMessages = document.getElementById('chat-messages');
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${role}`;
  
  const roleLabel = role === 'user' ? '나' : '챗봇';
  messageDiv.innerHTML = `
    <div class="message-role">${roleLabel}</div>
    <div class="message-content">${content}</div>
  `;
  
  chatMessages.appendChild(messageDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// 초기화 함수
async function init() {
  document.querySelector('#app').innerHTML = `
    <div class="container">
      <h1>🍽️ 저녁 메뉴 추천 챗봇</h1>
      <div id="api-status" class="api-status checking">🔍 API Key 확인 중...</div>
      
      <div class="chat-container">
        <div id="chat-messages" class="chat-messages"></div>
        <div class="chat-input-container">
          <input 
            type="text" 
            id="user-input" 
            class="chat-input" 
            placeholder="오늘 저녁 메뉴 추천해줘!"
            autocomplete="off"
          />
          <button id="send-button" class="send-button">전송</button>
        </div>
      </div>
    </div>
  `;

  // API Key 확인
  await checkApiKey();

  // 초기 환영 메시지
  if (apiKeyStatus === 'valid') {
    const welcomeMessage = '안녕하세요! 저녁 메뉴를 추천해드리는 챗봇입니다. 오늘 어떤 메뉴가 먹고 싶으신가요?';
    displayMessage('assistant', welcomeMessage);
    chatHistory.push({
      role: 'assistant',
      content: welcomeMessage
    });
  }

  // 이벤트 리스너 설정
  const userInput = document.getElementById('user-input');
  const sendButton = document.getElementById('send-button');

  const handleSend = async () => {
    const message = userInput.value.trim();
    if (!message || apiKeyStatus !== 'valid') return;

    // 사용자 메시지 표시
    displayMessage('user', message);
    userInput.value = '';
    userInput.disabled = true;
    sendButton.disabled = true;

    // 로딩 표시
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'message assistant loading';
    loadingDiv.innerHTML = `
      <div class="message-role">챗봇</div>
      <div class="message-content">💭 생각 중...</div>
    `;
    document.getElementById('chat-messages').appendChild(loadingDiv);

    // API 호출
    const response = await sendMessage(message);

    // 로딩 메시지 제거
    loadingDiv.remove();

    // 응답 표시
    displayMessage('assistant', response);

    // 입력 필드 활성화
    userInput.disabled = false;
    sendButton.disabled = false;
    userInput.focus();
  };

  sendButton.addEventListener('click', handleSend);
  userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  });

  userInput.focus();
}

// 페이지 로드 시 초기화
init();
