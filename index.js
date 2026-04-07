const chat = document.getElementById("chat");
const sendBtn = document.getElementById("send-btn");
const log = document.getElementById("log");

const wsUrl = "ws://localhost:3000";
const ws = new WebSocket(wsUrl);

ws.addEventListener("open", (ev) => {
    console.log("OPEN");
    console.log(ev);
});

ws.addEventListener("close", (ev) => {
    console.log("CLOSE");
    console.log(ev);
});

ws.addEventListener("message", (ev) => {
    console.log("MESSAGE");
    console.log(ev);
});

sendBtn.addEventListener("click", () => {
    if (ws.readyState !== WebSocket.OPEN) {
        console.log("socket not open");
        return;
    }
    const text = chat.value;
    ws.send(text);
    log.textContent += text + "\n";
    chat.value = "";
});
