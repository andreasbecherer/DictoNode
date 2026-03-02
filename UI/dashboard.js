const { ipcRenderer } = require('electron');

// Setup Logs
const logsContainer = document.getElementById('logs');

function addLog(message, type = 'system') {
    const div = document.createElement('div');
    div.className = `log-entry ${type}`;

    const time = new Date().toLocaleTimeString([], { hour12: false });
    div.innerText = `[${time}] ${message}`;

    logsContainer.appendChild(div);
    logsContainer.scrollTop = logsContainer.scrollHeight;
}

// Listen for messages from main process
ipcRenderer.on('log', (event, data) => {
    addLog(data.msg, data.type);
});

// Update Status dot
ipcRenderer.on('status-update', (event, status) => {
    const dot = document.querySelector('.dot');
    const text = document.querySelector('.status-indicator span');

    if (status === 'engine-online') {
        dot.className = 'dot active';
        text.innerText = 'Engine Running';
        text.style.color = 'var(--success)';
    } else if (status === 'error') {
        dot.className = 'dot inactive';
        text.innerText = 'Engine Error';
        text.style.color = '#ef4444';
    }
});

// UI Record Button
const recordBtn = document.getElementById('record-btn');
let isUiRecording = false;

if (recordBtn) {
    recordBtn.addEventListener('click', () => {
        if (!isUiRecording) {
            ipcRenderer.send('ui-start-record');
            recordBtn.innerText = '⏹ Stop Recording';
            recordBtn.classList.add('recording');
            isUiRecording = true;
        } else {
            ipcRenderer.send('ui-stop-record');
            recordBtn.innerText = '🎙️ Start Recording';
            recordBtn.classList.remove('recording');
            isUiRecording = false;
        }
    });
}

ipcRenderer.on('reset-ui-button', () => {
    if (isUiRecording && recordBtn) {
        recordBtn.innerText = '🎙️ Start Recording';
        recordBtn.classList.remove('recording');
        isUiRecording = false;
    }
});
