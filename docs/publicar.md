# Como publicar o app

Este guia é para fazer uma vez. Depois, cada atualização é publicada sozinha quando o código chega ao GitHub.

## 1. Escolha sua frase-senha

- Use **4 ou mais palavras** que só você saiba (ex.: quatro palavras aleatórias, sem relação entre si).
- **Guarde-a num lugar seguro** (gerenciador de senhas ou papel guardado). Ela será pedida uma vez em cada aparelho.
- Se esquecê-la: os arquivos `.sqlite` continuam no seu PC; basta gerar de novo (passo 2) com uma frase nova.

## 2. Gere a Bíblia criptografada (no seu PC)

No PowerShell, dentro da pasta do projeto:

```powershell
$env:BIBLE_PASSPHRASE = "sua frase-senha aqui"; npm run bible:build; npm run bible:verify; Remove-Item Env:BIBLE_PASSPHRASE
```

Isso cria `public/data/ara.bin` (criptografado) e `public/data/ara.bin.sha256`. Os arquivos `.sqlite` **nunca** vão para o GitHub.

## 3. Crie o repositório no GitHub

1. Em github.com → **New repository** → nome `bible-study` → **Public** → *Create*.
2. Em **Settings → Pages**, em *Source*, escolha **GitHub Actions**.
3. Em **Settings → Secrets and variables → Actions → New repository secret**: nome `BIBLE_PASSPHRASE`, valor = sua frase-senha.

## 4. Envie o código

O assistente faz este passo **somente com sua autorização**. O endereço do app será `https://SEU-USUARIO.github.io/bible-study/`.

## 5. Instale no celular (Xiaomi Poco X6 Pro)

1. Abra o endereço no **Chrome** (não no navegador da Xiaomi).
2. Menu ⋮ → **Instalar app** / **Adicionar à tela inicial**.
3. Abra o app, digite a frase-senha uma vez. Depois disso funciona sem internet.

## Verificação de segurança

A cada publicação, o GitHub verifica automaticamente que nenhum `.sqlite` foi enviado e que não há texto bíblico legível no site. Se houver, a publicação é interrompida.
