const express = require('express');
const axios = require('axios');
const app = express();
app.use(express.json());

const BOT_TOKEN = process.env.BOT_TOKEN;
const CHAT_ID = process.env.CHAT_ID;
const FMP_API_KEY = process.env.FMP_API_KEY;
const TRADINGVIEW_WEBHOOK_SECRET = process.env.TRADINGVIEW_WEBHOOK_SECRET || 'gizli123';
const PORT = process.env.PORT || 3000;

let lastSignal = null;
let lastSignalTime = 0;

app.get('/', (req, res) => {
    res.send('GOLDUS30 v3 Macro Bot Active');
});

app.post('/webhook', async (req, res) => {
    try {
        if (req.body.secret!== TRADINGVIEW_WEBHOOK_SECRET) {
            return res.status(401).send('Unauthorized');
        }

        const { symbol, signal, price, tf } = req.body;
        const now = Date.now();

        if (lastSignal === signal && now - lastSignalTime < 300000) {
            return res.status(200).send('Duplicate signal blocked');
        }

        const macroData = await getMacroData();
        const message = formatMessage(symbol, signal, price, tf, macroData);

        await sendTelegram(message);
        lastSignal = signal;
        lastSignalTime = now;

        res.status(200).send('Signal sent');
    } catch (error) {
        console.error(error);
        res.status(500).send('Error');
    }
});

async function getMacroData() {
    try {
        const dxy = await axios.get(`https://financialmodelingprep.com/api/v3/quote/DXY?apikey=${FMP_API_KEY}`);
        const vix = await axios.get(`https://financialmodelingprep.com/api/v3/quote/^VIX?apikey=${FMP_API_KEY}`);
        return {
            dxy: dxy.data[0]?.price?.toFixed(2) || 'N/A',
            vix: vix.data[0]?.price?.toFixed(2) || 'N/A'
        };
    } catch {
        return { dxy: 'N/A', vix: 'N/A' };
    }
}

function formatMessage(symbol, signal, price, tf, macro) {
    const emoji = signal === 'BUY'? '🟢' : '🔴';
    const dxyStatus = parseFloat(macro.dxy) > 104? 'Güçlü Dolar' : 'Zayıf Dolar';
    const vixStatus = parseFloat(macro.vix) > 20? 'Yüksek Risk' : 'Düşük Risk';

    return `${emoji} ${symbol} ${signal} Sinyali ${emoji}

📊 Fiyat: ${price}
⏱️ Zaman: ${tf}
💵 DXY: ${macro.dxy} | ${dxyStatus}
😱 VIX: ${macro.vix} | ${vixStatus}

⚠️ Finansal tavsiye değildir.`;
}

async function sendTelegram(text) {
    const url = https://api.telegram.org/bot${BOT_TOKEN}/sendMessage;
    await axios.post(url, {
        chat_id: CHAT_ID,
        text: text,
        parse_mode: 'Markdown'
    });
}

app.listen(PORT, () => {
    console.log(`Bot running on port ${PORT}`);
});
