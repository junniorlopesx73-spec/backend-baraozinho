const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
// AQUI ESTÁ O SEGREDO: process.env.PORT é usado pelo Render (Nuvem). 3001 é usado pelo seu PC.
const PORT = process.env.PORT || 3001;

// 1. Configuração de Segurança e Acesso (CORS)
app.use(cors());
app.use(express.json());

// --- DADOS DE SEGURANÇA (BACKUP) ---
const BACKUP_AGREEMENTS = [
    { id: 3, name: "Gov. Maranhão (MA)" },
    { id: 20, name: "Gov. Goiás (GO)" },
    { id: 62, name: "Prefeitura Açailândia" },
    { id: 18, name: "Prefeitura São Luís" },
    { id: 999, name: "SIAPE (Federal)" },
    { id: 888, name: "INSS (Aposentados)" }
];

// --- CABEÇALHOS BLINDADOS ---
const HEADERS_BROWSER = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
    'Referer': 'https://bcbrbank.com.br/',
    'Origin': 'https://bcbrbank.com.br',
    'X-Requested-With': 'XMLHttpRequest',
    'Sec-Ch-Ua': '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
    'Sec-Ch-Ua-Mobile': '?0',
    'Sec-Ch-Ua-Platform': '"Windows"'
};

// ROTA 1: LISTAR CONVÊNIOS (GET /api/agreements)
app.get('/api/agreements', async (req, res) => {
    console.log('🔄 [REQ] Recebi pedido de lista de convênios...');
    
    try {
        const response = await axios.get('https://bcbrbank.com.br/calculadora/partners/api/agreements', {
            headers: HEADERS_BROWSER,
            timeout: 8000
        });
        
        let lista = [];
        if (Array.isArray(response.data)) {
            lista = response.data;
        } else if (response.data && response.data.data) {
            lista = response.data.data;
        }

        if (lista.length > 0) {
            console.log(`✅ [SUCESSO] ${lista.length} convênios encontrados.`);
            const listaLimpa = lista.map(item => ({
                id: item.id || item.idConvenio,
                name: item.name || item.nome || item.descricao || `Convênio ${item.id}`
            }));
            return res.json(listaLimpa);
        } else {
            throw new Error("Lista oficial veio vazia");
        }

    } catch (error) {
        console.warn(`⚠️ [ALERTA] Falha na conexão oficial: ${error.message}`);
        console.log('⚡ [BACKUP] Enviando lista de backup local.');
        res.json(BACKUP_AGREEMENTS);
    }
});

// ROTA 2: SIMULAR (GET /api/simulate)
app.get('/api/simulate', async (req, res) => {
    const { convenio, valor, prazo } = req.query;

    console.log(`\n🧮 [REQ] Simulando: Convênio ${convenio} | R$ ${valor} | ${prazo}x`);

    if (!convenio || !valor || !prazo) {
        return res.status(400).json({ error: "Faltam dados para simular." });
    }

    try {
        const params = {
            convenio: convenio,
            tipo: 'VALOR_SAQUE',
            prazo: prazo,
            valor: valor
        };

        const targetUrl = 'https://bcbrbank.com.br/calculadora/partners/api/simulate';
        
        // --- LOGS DETALHADOS ---
        const queryString = new URLSearchParams(params).toString();
        const fullUrl = `${targetUrl}?${queryString}`;
        console.log(`🔗 [DEBUG] URL: ${fullUrl}`);

        const response = await axios.get(targetUrl, {
            params,
            headers: HEADERS_BROWSER,
            timeout: 10000
        });

        console.log(`📥 [RESP] Status: ${response.status}`);
        res.json(response.data);

    } catch (error) {
        console.error("❌ [ERRO] Falha ao simular:", error.message);
        if (error.response) {
            console.error(`   Status Code: ${error.response.status}`);
        }
        res.status(500).json({ error: "Erro na simulação", details: error.message });
    }
});

app.listen(PORT, () => {
    console.log("=================================================");
    console.log(`🚀 SERVIDOR "BARAOZINHO" ONLINE NA PORTA ${PORT}`);
    console.log("=================================================");
});