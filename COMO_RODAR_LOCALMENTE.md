# Como executar o Fleet SaaS localmente

Este guia prepara o projeto em um computador local para demonstração. Ele usa um banco PostgreSQL próprio; não use o arquivo `.env` de outra pessoa nem credenciais de produção.

## Requisitos

- Node.js 20 ou superior e npm.
- PostgreSQL instalado e em execução, ou uma instância de banco PostgreSQL sua.
- Git, caso ainda precise baixar o projeto.

## 1. Abrir a pasta do projeto

No PowerShell, entre na pasta que contém este `package.json`:

```powershell
cd caminho\para\fleet-saas
```

Se estiver usando o repositório Git:

```powershell
git clone URL_DO_REPOSITORIO
cd fleet-saas
```

## 2. Criar o banco PostgreSQL

Inicie o PostgreSQL e crie um banco chamado `fleet_saas`. Isso pode ser feito pelo pgAdmin ou pelo terminal. A conta usada na URL de conexão precisa ter permissão para criar tabelas e índices nesse banco.

## 3. Configurar o ambiente

Crie o arquivo local a partir do exemplo:

```powershell
Copy-Item .env.example .env
```

Abra `.env` e ajuste pelo menos:

- `DATABASE_URL`: endereço do banco local, usuário, senha e nome do banco. O exemplo pressupõe PostgreSQL em `localhost:5432`, banco `fleet_saas` e usuário `postgres`; ajuste a senha conforme a instalação.
- `NEXTAUTH_SECRET`: substitua o valor de exemplo por uma chave aleatória. Para gerar uma no PowerShell, execute `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` e copie o resultado para `.env`.
- `NEXTAUTH_URL` e `NEXT_PUBLIC_APP_URL`: mantenha `http://localhost:3000` para a execução padrão.

Se usar um pooler PostgreSQL/Supabase em vez do banco local, use a URL fornecida pelo próprio serviço e acrescente `connection_limit=3` aos parâmetros da URL. Por exemplo, se a URL já tiver `?sslmode=require`, acrescente `&connection_limit=3`. Não publique nem envie o arquivo `.env`, pois ele contém credenciais.

As integrações de pagamento, Telegram, envio de e-mail e Ollama precisam de serviços e credenciais próprios. Elas não são necessárias para instalar e abrir as telas principais. Para demonstrar essas integrações, configure as respectivas variáveis no `.env` com credenciais de teste.

## 4. Instalar dependências e preparar o banco

No PowerShell do Windows, use os comandos `npm.cmd` abaixo:

```powershell
npm.cmd install
npm.cmd run prisma:generate
npm.cmd run prisma:migrate
npm.cmd run seed
```

As migrações criam a estrutura das tabelas. O seed adiciona dados de demonstração, incluindo empresa, veículos e motorista.

## 5. Iniciar o sistema

```powershell
npm.cmd run dev
```

Quando o terminal mostrar `Ready`, abra [http://localhost:3000](http://localhost:3000). Mantenha o terminal aberto enquanto usa o sistema. Para parar o servidor, pressione `Ctrl+C` nesse terminal.

Se a porta 3000 já estiver ocupada, o Next.js pode escolher outra, como 3001. Use o endereço exibido na linha `Local:` e ajuste `NEXTAUTH_URL` e `NEXT_PUBLIC_APP_URL` no `.env` para essa mesma porta; depois reinicie o servidor.

## Acesso de demonstração

Depois de executar o seed, use:

```text
E-mail: admin@demo.com
Senha: Demo@123456
```

Essa conta é apenas para ambiente local de demonstração. Não a use em produção.

## Verificar a instalação

Abra [http://localhost:3000/api/health](http://localhost:3000/api/health). Com o banco acessível, a resposta deve incluir `"ok": true` e `"database": "ok"`.

Para compilar o projeto:

```powershell
npm.cmd run build
```

## Problemas comuns

- **`npm.ps1` bloqueado pelo PowerShell:** use `npm.cmd` como nos exemplos.
- **Erro de conexão do Prisma:** confira se o PostgreSQL está ligado, se o banco foi criado e se `DATABASE_URL` contém usuário, senha, host, porta e nome corretos.
- **`max clients reached` no Supabase/pooler:** limite conexões com `connection_limit=3`, encerre outros servidores locais do projeto e tente novamente.
- **Redirecionamento para outra porta após login:** confirme que `NEXTAUTH_URL`, `NEXT_PUBLIC_APP_URL` e o endereço indicado em `Local:` usam a mesma porta; reinicie o servidor após editar `.env`.
- **Porta ocupada:** encerre o outro processo que usa a porta ou use a porta alternativa indicada no terminal e atualize as duas URLs no `.env`.
