class Messenger {
    constructor() {
        this.socket = null;
        this.currentUser = null;
        this.isConnected = false;
        this.serverUrl = '';
        
        this.initializeElements();
        this.setupEventListeners();
        this.showLoginModal();
    }

    initializeElements() {
        // Основные элементы
        this.loginModal = document.getElementById('login-modal');
        this.loginForm = document.getElementById('login-form');
        this.usernameInput = document.getElementById('username-input');
        this.serverUrlInput = document.getElementById('server-url');
        
        this.messagesContainer = document.getElementById('messages-container');
        this.messageForm = document.getElementById('message-form');
        this.messageInput = document.getElementById('message-input');
        
        this.usersList = document.getElementById('users-list');
        this.usersCount = document.getElementById('users-count');
        this.connectionStatus = document.getElementById('connection-status');
    }

    setupEventListeners() {
        // Форма входа
        this.loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        // Форма отправки сообщения
        this.messageForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.sendMessage();
        });

        // Автофокус на поле ввода сообщения
        this.messageInput.addEventListener('focus', () => {
            this.scrollToBottom();
        });
    }

    handleLogin() {
        const username = this.usernameInput.value.trim();
        this.serverUrl = this.serverUrlInput.value.trim();
        
        if (!username) {
            alert('Пожалуйста, введите имя пользователя');
            return;
        }

        if (!this.serverUrl) {
            alert('Пожалуйста, укажите URL сервера');
            return;
        }

        if (username.length > 20) {
            alert('Имя пользователя не должно превышать 20 символов');
            return;
        }

        this.currentUser = username;
        this.connectToServer();
        this.hideLoginModal();
    }

    connectToServer() {
        try {
            // Подключаемся к внешнему серверу
            this.socket = io(this.serverUrl, {
                transports: ['websocket']
            });

            this.updateConnectionStatus('connecting', 'Подключение...');

            this.socket.on('connect', () => {
                this.isConnected = true;
                this.updateConnectionStatus('connected', 'Подключено');
                this.socket.emit('user-join', this.currentUser);
                this.enableMessageInput();
            });

            this.socket.on('disconnect', (reason) => {
                this.isConnected = false;
                this.updateConnectionStatus('disconnected', 'Отключено');
                this.disableMessageInput();
                this.showStatusMessage(`Соединение потеряно: ${reason}`);
            });

            this.socket.on('connect_error', (error) => {
                this.updateConnectionStatus('error', 'Ошибка подключения');
                this.showStatusMessage(`Ошибка подключения: ${error.message}`);
                this.disableMessageInput();
            });

            // Обработчики событий
            this.socket.on('message-history', (messages) => {
                this.renderMessageHistory(messages);
            });

            this.socket.on('new-message', (message) => {
                this.renderMessage(message);
            });

            this.socket.on('user-joined', (data) => {
                this.showStatusMessage(`Пользователь ${data.username} присоединился к чату`);
                this.updateUsersCount(data.usersCount);
            });

            this.socket.on('user-left', (data) => {
                this.showStatusMessage(`Пользователь ${data.username} покинул чат`);
                this.updateUsersCount(data.usersCount);
            });

            this.socket.on('users-update', (users) => {
                this.renderUsersList(users);
            });

        } catch (error) {
            console.error('Ошибка подключения:', error);
            this.updateConnectionStatus('error', 'Ошибка подключения');
            this.showStatusMessage('Не удалось подключиться к серверу');
        }
    }

    updateConnectionStatus(status, text) {
        this.connectionStatus.textContent = text;
        this.connectionStatus.className = `connection-status ${status}`;
    }

    enableMessageInput() {
        this.messageInput.disabled = false;
        this.messageForm.querySelector('button').disabled = false;
        this.messageInput.placeholder = 'Введите сообщение...';
    }

    disableMessageInput() {
        this.messageInput.disabled = true;
        this.messageForm.querySelector('button').disabled = true;
        this.messageInput.placeholder = 'Подключение...';
    }

    sendMessage() {
        const text = this.messageInput.value.trim();
        
        if (!text || !this.isConnected) return;

        this.socket.emit('send-message', { text });
        this.messageInput.value = '';
        this.messageInput.focus();
    }

    renderMessageHistory(messages) {
        this.messagesContainer.innerHTML = '';
        messages.forEach(message => this.renderMessage(message));
        this.scrollToBottom();
    }

    renderMessage(message) {
        const messageElement = document.createElement('div');
        messageElement.className = `message ${message.username === this.currentUser ? 'own' : 'other'}`;
        
        const timestamp = new Date(message.timestamp).toLocaleTimeString('ru-RU', {
            hour: '2-digit',
            minute: '2-digit'
        });

        messageElement.innerHTML = `
            <div class="message-header">
                <strong>${this.escapeHtml(message.username)}</strong>
                <span>${timestamp}</span>
            </div>
            <div class="message-text">${this.escapeHtml(message.text)}</div>
        `;

        this.messagesContainer.appendChild(messageElement);
        this.scrollToBottom();
    }

    renderUsersList(users) {
        this.usersList.innerHTML = '';
        
        users.forEach(user => {
            const userElement = document.createElement('li');
            userElement.className = 'user-item';
            userElement.innerHTML = `
                <span class="user-name">${this.escapeHtml(user.username)}</span>
                <span class="user-status online"></span>
            `;
            this.usersList.appendChild(userElement);
        });
    }

    showStatusMessage(text) {
        const statusElement = document.createElement('div');
        statusElement.className = 'message status-message';
        statusElement.style.cssText = `
            text-align: center;
            color: #718096;
            font-style: italic;
            max-width: 100%;
            background: transparent;
            border: none;
            margin: 0.5rem 0;
        `;
        statusElement.textContent = text;
        
        this.messagesContainer.appendChild(statusElement);
        this.scrollToBottom();
    }

    updateUsersCount(count) {
        this.usersCount.textContent = count;
    }

    scrollToBottom() {
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }

    showLoginModal() {
        this.loginModal.style.display = 'flex';
        this.usernameInput.focus();
    }

    hideLoginModal() {
        this.loginModal.style.display = 'none';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Инициализация приложения после загрузки DOM
document.addEventListener('DOMContentLoaded', () => {
    new Messenger();
});