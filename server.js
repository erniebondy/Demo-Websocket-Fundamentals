import http from "node:http";
import { readFile, readFileSync } from "node:fs";

const server = http.createServer();

server.addListener("upgrade", (req, socket, head) => {
    // console.log("SOCKET----");
    // console.log(socket);
    // console.log("HEAD-----");
    // const buf = Buffer.from(head.buffer);
    // console.log(buf.toString("utf8"));

    const key = req.headers["sec-websocket-key"];

    if (!key) {
        socket.end("HTTP/1.1 400 Bad Request\r\n\r\n");
        return;
    }

    const magic = key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
    crypto.subtle.digest("SHA-1", Buffer.from(magic)).then((digest) => {
        const base64 = Buffer.from(digest).toString("base64");
        return base64;
    }).then((value) => {
        
        const responseHeaders = [
            "HTTP/1.1 101 Switching Protocols",
            "Upgrade: websocket",
            "Connection: Upgrade",
            `Sec-WebSocket-Accept: ${value}`,
            "\r\n"
        ];

        socket.write(responseHeaders.join("\r\n"), (err) => {
            if (err) {
                console.log(`SOCKET WRITE ERROR ${err.message}`);
                return;
            }

            console.log("HANDSHAKE SUCCESS!");
        });
    
    });

    socket.on("data", (chunk) => {
        
        console.log("chunk-------");

        const fin = (chunk[0] & 0b1000_0000) >> 7;
        console.log("fin", fin);

        const opcode = chunk[0] & 0b0000_1111;
        console.log("opcode", opcode);

        const mask = (chunk[1] & 0b1000_0000) >> 7;
        console.log("mask", mask);

        const payloadLength = chunk[1] & 0b0111_1111;
        console.log("payload length", payloadLength);

        if (opcode === 8) {
            console.log("Connection closed");
            return;
        }

        if (!Boolean(mask)) {
            console.error("SOCKET DATA HAS NO MASK!");
            return;
        }

        let maskingKeyByteBegin = 0;
        const maskingKeyByteSize = 4;

        if (payloadLength <= 125)
            maskingKeyByteBegin = 2;
        else if (payloadLength === 126) {
            // Read the next 2 bytes for length
            payloadLength = parseInt(chunk.slice(2, 2).toString("hex"), 16);
            maskingKeyByteBegin = 5;
        }
        else if (payloadLength === 127) {
            // Read the next 4 bytes for length
            payloadLength = parseInt(chunk.slice(2, 2).toString("hex"), 16);
            maskingKeyByteBegin = 11;
        }
        else
            maskingKeyByteBegin = null;

        const maskingKeyArr = chunk.slice(maskingKeyByteBegin, maskingKeyByteBegin + maskingKeyByteSize);
        
        // Length in bytes
        const extensionDataLength = 0;
        const appDataLength = payloadLength - extensionDataLength;
        const payloadBeginByte = maskingKeyByteBegin + maskingKeyByteSize;
        const payload = chunk.slice(payloadBeginByte, payloadBeginByte + appDataLength);

        const data = Buffer.alloc(appDataLength);
        for (let i = 0; i < payloadLength; ++i) {
            data[i] = payload[i] ^ maskingKeyArr[i%4];
        }

        const msg = data.toString("utf8");
        console.log("INCOMING DATA", msg);
        writeFrame("I got your message, " + msg, socket);
        
    });
    
    function writeFrame(msg, socket) {
        
        const b1 = 0b1000_0001;

        // Handle lengths 
        const payloadLen = msg.length;
        const b2 = payloadLen; // Mask bit is always set to '0'
        const b3 = Buffer.from(msg, "utf8");

        const frame = Buffer.alloc(2 + b3.length);
        frame[0] = b1;
        frame[1] = b2;
        b3.copy(frame, 2);

        socket.write(frame);
    }

    socket.on("end", () => {
        console.log("END-----");
    });
    
    
    

});

server.addListener("request", (req, rsp) => {
    console.log("INCOMING!");
    console.log(`${req.method} ${req.url}`);
    
    if (req.method === "GET") {
        if (req.url === "/") {
        
            try {
                const data = readFileSync("./index.html");
                return rsp.end(data);
            } catch (err) {
                console.error(err);
            }

            return rsp.end("not ok");
        }

        if (req.url === "/index.js") {
        
            try {
                const data = readFileSync("./index.js");
                return rsp.end(data);
            } catch (err) {
                console.error(err);
            }

            return rsp.end("not ok");
        }
        return;
    }
});

server.listen(3000, () => {
    console.log("listening 3000...");
});