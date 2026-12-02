// Migrated from commands/simage-alt.js
// تحويل ملصق (webp) إلى صورة (png) باستخدام ffmpeg

const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs');
const path = require('path');
const { getLang } = require('../lib/lang');

const TEMP_DIR = path.join(__dirname, '..', 'temp');

function convert(tempInput, tempOutput) {
    return new Promise((resolve, reject) => {
        ffmpeg(tempInput)
            .output(tempOutput)
            .on('end', resolve)
            .on('error', reject)
            .run();
    });
}

async function simageCommand(sock, quotedMessage, chatId) {
    const tempSticker = path.join(TEMP_DIR, `temp_${Date.now()}.webp`);
    const tempOutput = path.join(TEMP_DIR, `image_${Date.now()}.png`);

    try {
        if (!quotedMessage?.stickerMessage) {
            await sock.sendMessage(chatId, { text: getLang(sock).simage_no_sticker_alt });
            return;
        }

        fs.mkdirSync(TEMP_DIR, { recursive: true });

        const stream = await downloadContentFromMessage(quotedMessage.stickerMessage, 'sticker');
        let buffer = Buffer.from([]);
        for await (const chunk of stream) {
            buffer = Buffer.concat([buffer, chunk]);
        }

        fs.writeFileSync(tempSticker, buffer);
        await convert(tempSticker, tempOutput);

        await sock.sendMessage(chatId, {
            image: fs.readFileSync(tempOutput),
            caption: getLang(sock).simage_image,
        });
    } catch (error) {
        console.error('Error in simage-alt command:', error);
        await sock.sendMessage(chatId, { text: getLang(sock).simage_failed });
    } finally {
        for (const file of [tempSticker, tempOutput]) {
            try { fs.unlinkSync(file); } catch (_) {}
        }
    }
}

const { bot } = require('../lib/pluginLoader');

bot({
    command: ['simage-alt'],
    description: 'أمر simage-alt',
    category: 'general',
}, async (sock, chatId, message, args, query, ctx) => {
    const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quoted?.stickerMessage) {
        await sock.sendMessage(chatId, {
            text: 'من فضلك رد على ملصق بـ ' + ctx.effectivePrefix + 'simage-alt.',
        });
        return;
    }
    await simageCommand(sock, quoted, chatId);
});
