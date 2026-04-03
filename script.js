// 🚀 Clinic Chatbot (FINAL PRODUCTION VERSION - STABLE & CLEAN)

class ClinicChatbot {
    constructor() {
        this.chatArea = document.getElementById('chatArea');
        this.messageInput = document.getElementById('messageInput');
        this.sendButton = document.getElementById('sendButton');
        
        this.sessionId = this.getOrCreateSessionId();
        this.isSending = false;
        
        this.initEventListeners();
        this.scrollToBottom();
        
        console.log("Session ID:", this.sessionId);
    }
    
    // 🔐 Session ID
    getOrCreateSessionId() {
        let sessionId = localStorage.getItem('clinic_session_id');
        if (!sessionId) {
            sessionId = "clinic_" + Date.now() + "_" + Math.random().toString(36).substring(2, 10);
            localStorage.setItem('clinic_session_id', sessionId);
        }
        return sessionId;
    }
    
    // 🎧 Events
    initEventListeners() {
        this.sendButton.addEventListener('click', () => this.sendMessage());

        this.messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        this.messageInput.addEventListener('input', () => this.toggleSendButton());
    }
    
    toggleSendButton() {
        const text = this.messageInput.value.trim();
        this.sendButton.disabled = !text || this.isSending;
    }
    
    // 📤 SEND MESSAGE
    async sendMessage() {
        const message = this.messageInput.value.trim();
        if (!message || this.isSending) return;

        this.addMessage(message, 'user');
        this.messageInput.value = '';
        this.toggleSendButton();

        this.isSending = true;
        this.sendButton.disabled = true;

        try {
            await new Promise(r => setTimeout(r, 300));

            // ⌨️ Show typing indicator
            const typingDiv = this.showTyping();

            const response = await this.sendMessageToAPI(message);
            let botReply = response?.output || "No response from server";

            // remove typing
            typingDiv.remove();

            // animated message
            await this.addMessage(botReply, 'bot', true);

        } catch (error) {
            console.error('❌ API Error:', error);
            this.addMessage('Server error. Please try again.', 'bot');
        } finally {
            this.isSending = false;
            this.toggleSendButton();
        }
    }
    
    // ⌨️ Typing indicator
    showTyping() {
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message bot-message';

        const bubble = document.createElement('div');
        bubble.className = 'message-bubble typing';

        bubble.innerHTML = `
            <span class="dot"></span>
            <span class="dot"></span>
            <span class="dot"></span>
        `;

        typingDiv.appendChild(bubble);
        this.chatArea.appendChild(typingDiv);
        this.scrollToBottom();

        return typingDiv;
    }

    // 🧠 CLEAN RESPONSE (CRITICAL FIX)
    cleanResponse(text) {
        if (!text) return "";

        text = text.replace(/\{\\?"?$/, '');
        text = text.replace(/\\?"?\}$/, '');
        text = text.replace(/\{.*$/, '');
        text = text.replace(/\\"/g, '"');

        return text.trim();
    }

    // 🔗 API CALL (HARDENED)
    async sendMessageToAPI(message) {
        const webhookUrl = 'http://localhost:5678/webhook/d5992f29-5a1f-42a0-8cc9-d31f66ee52a6/chat';

        const payload = {
            sessionId: this.sessionId,
            action: "sendMessage",
            chatInput: message
        };

        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const rawText = await response.text();
        console.log("📥 RAW RESPONSE:", rawText);

        let output = "";

        // ✅ Try JSON
        try {
            const data = JSON.parse(rawText);

            if (data.output) output = data.output;
            else if (Array.isArray(data) && data[0]?.output) output = data[0].output;
            else if (data.data?.output) output = data.data.output;

        } catch {
            console.warn("⚠️ Not JSON, fallback...");
        }

        // ✅ Regex fallback
        if (!output) {
            const match = rawText.match(/"output"\s*:\s*"([\s\S]*?)"/);
            if (match) output = match[1];
        }

        // ✅ Streaming fallback
        if (!output) {
            const contentMatches = rawText.match(/"content":"(.*?)"/g);
            if (contentMatches) {
                output = contentMatches
                    .map(m => m.replace(/"content":"|"/g, ''))
                    .join('');
            }
        }

        // ✅ Last fallback
        if (!output) {
            output = rawText;
        }

        // 🔥 CLEAN FINAL OUTPUT
        output = this.cleanResponse(output);

        return { output: output || "⚠️ Empty response" };
    }
    
    // 💬 ADD MESSAGE
    async addMessage(text, sender, isTyping = false) {
        if (!text) text = "Empty message";

        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;

        const bubble = document.createElement('div');
        bubble.className = 'message-bubble';

        messageDiv.appendChild(bubble);
        this.chatArea.appendChild(messageDiv);

        this.scrollToBottom();

        if (isTyping) {
            await this.typeText(bubble, text);
        } else {
            bubble.innerHTML = this.formatText(text);
        }
    }

    // ✨ Typing animation
    async typeText(element, text) {
        const formatted = this.formatText(text);
        let i = 0;

        while (i < formatted.length) {
            element.innerHTML = formatted.slice(0, i + 1);
            i++;
            await new Promise(r => setTimeout(r, 12));
            this.scrollToBottom();
        }
    }

    // 🎨 FORMATTER
    formatText(text) {
        text = text.replace(/\\n/g, '\n');
        text = text.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
        text = text.replace(/^- (.*)$/gm, '• $1');
        text = text.replace(/\n/g, '<br>');
        return text.trim();
    }

    scrollToBottom() {
        this.chatArea.scrollTop = this.chatArea.scrollHeight;
    }
}

// 🚀 INIT
document.addEventListener('DOMContentLoaded', () => {
    new ClinicChatbot();
});