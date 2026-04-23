# SOFT-HAIR-SERVER

Servidor centralizado do SoftHair - Banco de dados e API para clientes (desktop e mobile).

## 🏗️ Arquitetura

```
┌─────────────────────────────────────────────────────────┐
│                    SOFT-HAIR-SERVER                      │
│              (Banco de Dados Centralizado)              │
│                      Porta: 3000                         │
└─────────────────────────────────────────────────────────┘
                          │
          ┌───────────────┼───────────────┐
          │               │               │
    ┌─────▼─────┐   ┌────▼────┐   ┌─────▼──────┐
    │   Mobile  │   │ Desktop │   │   Web      │
    │   (APK)   │   │  (App)  │   │  (Browser) │
    └───────────┘   └─────────┘   └────────────┘
```

## 📋 Pré-requisitos

- Node.js 18+
- PostgreSQL 14+
- 2GB RAM mínimo
- 10GB espaço em disco

## 🚀 Instalação

### 1. Clonar repositório
```bash
git clone https://github.com/guijoioj/SOFT-HAIR-SERVER.git
cd SOFT-HAIR-SERVER
```

### 2. Instalar dependências
```bash
npm install
```

### 3. Configurar banco de dados PostgreSQL
```bash
# Criar banco de dados
sudo -u postgres createdb softhair_central

# Criar usuário
sudo -u postgres psql -c "CREATE USER softhair WITH PASSWORD 'sua_senha_segura';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE softhair_central TO softhair;"
```

### 4. Configurar variáveis de ambiente
```bash
cp .env.example .env
# Editar .env com suas configurações
```

### 5. Inicializar banco de dados
```bash
npm run db:init
```

### 6. Iniciar servidor
```bash
npm run dev   # Desenvolvimento
npm start     # Produção
```

## 🔐 Configuração de Segurança

Edite o arquivo `.env`:

```env
# Database
DATABASE_URL=postgresql://softhair:sua_senha@localhost:5432/softhair_central

# Security (gerar valores fortes)
JWT_SECRET=$(openssl rand -hex 64)
API_KEY_MASTER=$(openssl rand -hex 32)
HMAC_SECRET=$(openssl rand -hex 64)
ENCRYPTION_KEY=$(openssl rand -hex 32)

# Server
PORT=3000
NODE_ENV=production
FORCE_HTTPS=true
```

## 📡 Endpoints da API

### Autenticação
- `POST /api/auth/register` - Registrar novo salão
- `POST /api/auth/login` - Login
- `POST /api/auth/device/register` - Registrar dispositivo
- `POST /api/auth/device/validate` - Validar dispositivo

### Clientes
- `GET /api/clientes` - Listar clientes
- `POST /api/clientes` - Criar cliente
- `PUT /api/clientes/:id` - Atualizar cliente
- `DELETE /api/clientes/:id` - Remover cliente

### Sincronização
- `GET /api/sync/changes` - Obter mudanças
- `POST /api/sync/push` - Enviar mudanças
- `GET /api/sync/last-sync` - Última sincronização

## 🔧 Configuração dos Clientes

### Desktop (SoftHair)
No arquivo `.env` do cliente:
```env
API_URL=http://localhost:3000/api
API_KEY=sua_api_key
DEVICE_TYPE=desktop
```

### Mobile (softhair-mobile)
No arquivo `.env` do app:
```env
EXPO_PUBLIC_API_URL=http://localhost:3000
EXPO_PUBLIC_API_KEY=sua_api_key
```

## 📊 Monitoramento

### Health Check
```bash
curl http://localhost:3000/api/health
```

### Logs
```bash
tail -f logs/server.log
```

## 💾 Backup

### Backup manual
```bash
npm run db:backup
```

### Backup automático (cron)
```bash
# Adicionar ao crontab
0 2 * * * cd /path/to/SOFT-HAIR-SERVER && npm run db:backup
```

## 🔄 Atualização

```bash
# Parar servidor
# Fazer backup
npm run db:backup

# Atualizar código
git pull

# Atualizar dependências
npm install

# Executar migrações
npm run db:migrate

# Reiniciar servidor
npm start
```

## 🐛 Troubleshooting

### Erro de conexão com banco
Verifique:
- PostgreSQL está rodando: `sudo systemctl status postgresql`
- Credenciais no `.env` estão corretas
- Banco `softhair_central` existe

### Porta em uso
```bash
# Encontrar processo
sudo lsof -i :3000

# Matar processo
sudo kill -9 <PID>
```

## 📞 Suporte

Para suporte, abra uma issue no GitHub ou entre em contato.

## 📝 Licença

MIT