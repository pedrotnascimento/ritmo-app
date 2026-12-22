# Ritmo · Gestão de alunos

Painel privado para personal trainer, em português brasileiro e adaptado a celular e desktop. Os identificadores funcionam também quando o navegador não oferece `crypto.randomUUID()`, incluindo alguns usos locais do Safari. O acesso é por e-mail e senha; não existe cadastro público nem área do aluno. Os dados de alunos, sessões e treinos são guardados em uma linha JSONB por conta no Supabase, com políticas de banco que restringem leitura e gravação à própria conta. O navegador mantém uma cópia local e o backup JSON continua disponível.

## Preparar o Supabase

1. Crie um projeto no Supabase.
2. No SQL Editor, execute [`supabase/schema.sql`](supabase/schema.sql). Ele cria a tabela e as políticas de segurança por usuário.
3. Em Authentication → Users, crie o único usuário com e-mail e senha. O app não oferece criação de contas.
4. Em Project Settings → API, copie a URL do projeto e a chave publicável (anon/publishable). Nunca use a `service_role` no navegador.

## Rodar localmente

Requer Node.js 20.19+ ou 22.12+.

```bash
npm install
```

Copie `.env.example` para `.env.local` e preencha:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-publicavel
```

Depois execute:

```bash
npm run dev
```

## Publicar na Vercel

1. Coloque este projeto em um repositório Git privado no GitHub.
2. Na Vercel, importe esse repositório; os comandos padrão do Vite (`npm install` e `npm run build`) são detectados automaticamente. O `vercel.json` inclui a rota de fallback para o app.
3. Em Project Settings → Environment Variables, adicione `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` aos ambientes Production e Preview.
4. Faça um novo deploy depois de salvar as variáveis.

As variáveis `VITE_` são embutidas no app do navegador. A chave publicável foi feita para esse uso; o isolamento dos dados depende das políticas RLS instaladas pelo SQL acima. Não coloque segredos administrativos no app nem no repositório.

## Sincronização e backups

No primeiro login em um aparelho, se a conta ainda não tiver dados remotos, o app envia o estado local atual para o Supabase. Se a conta já tiver dados, a versão da nuvem é carregada. Depois disso, alterações são gravadas na nuvem e mantidas também no armazenamento local do navegador. Use Backup para baixar um JSON antes de restaurar dados.

Os três perfis de demonstração são fictícios. Na primeira sincronização sem registro remoto, eles também serão enviados; remova-os pelo próprio app se não quiser mantê-los.
