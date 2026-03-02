const { ipcRenderer } = require('electron');

let mediaRecorder;
let audioChunks = [];

async function initAudio() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

        // We export as webm/opus which is standard for web, Whisper handles this fine
        mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });

        mediaRecorder.ondataavailable = (event) => {
            audioChunks.push(event.data);
        };

        mediaRecorder.onstop = async () => {
            const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
            const arrayBuffer = await audioBlob.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);

            ipcRenderer.send('audio-recorded', buffer);
        };
    } catch (err) {
        console.error('Error accessing microphone:', err);
        document.getElementById('text').innerText = 'Mic Error';
        document.getElementById('dot').classList.add('hidden');
    }
}

initAudio();

ipcRenderer.on('start-recording', () => {
    if (mediaRecorder && mediaRecorder.state === 'inactive') {
        audioChunks = [];
        mediaRecorder.start();
        document.getElementById('text').innerText = 'Listening...';
        document.getElementById('dot').className = 'recording-dot';
        document.getElementById('dot').classList.remove('hidden');
        document.getElementById('progress').classList.remove('show');
    }
});

ipcRenderer.on('stop-recording', () => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
        mediaRecorder.stop();
    }
});

ipcRenderer.on('set-status', (event, statusText) => {
    document.getElementById('text').innerText = statusText;
    const dot = document.getElementById('dot');
    const progress = document.getElementById('progress');

    if (statusText === 'Processing...') {
        dot.className = 'processing-icon';
        dot.classList.remove('hidden');
        progress.classList.add('show');
    } else {
        dot.className = 'recording-dot';
        dot.classList.add('hidden');
        progress.classList.remove('show');
    }
});
