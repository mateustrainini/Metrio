# Atualizar o app Android com Capacitor

Use este fluxo depois de alterar HTML, CSS ou JavaScript em `www/`.

## 1. Abra o terminal na raiz do Metrio

```powershell
Set-Location C:\wamp64\www\Metrio
```

Confirme que existem `package.json`, `capacitor.config.json`, `android/` e `www/index.html`.

## 2. Confira a configuração do Capacitor

O único arquivo de configuração de origem fica na raiz do projeto: [`capacitor.config.json`](./capacitor.config.json). A configuração deste projeto aponta para `www/`:

```json
{
  "appId": "com.mt.metrio",
  "appName": "Metrio",
  "webDir": "www"
}
```

Não altere `webDir` para `.`: o `index.html` está dentro de `www/`. O `npx cap sync android` gera a cópia usada em runtime em `android/app/src/main/assets/capacitor.config.json`; não crie nem edite essa cópia manualmente.

## 3. Sincronize os arquivos web

Na raiz do projeto, execute:

```powershell
npx cap sync android
```

Esse comando copia os arquivos de `www/` para a plataforma Android e sincroniza plugins e dependências nativas. Se precisar apenas copiar os arquivos web, use:

```powershell
npx cap copy android
```

## 4. Abra e execute no Android Studio

```powershell
npx cap open android
```

No Android Studio:

1. Aguarde a sincronização do Gradle.
2. Selecione um dispositivo ou emulador.
3. Execute o app com **Run ▶**.

## Ícone e favicon

O ícone de origem usado pelos recursos Android fica em `assets/icon.png`. A página web referencia `www/assets/icon.png`; ao substituir o ícone, atualize também a cópia web:

```powershell
Copy-Item assets\icon.png www\assets\icon.png -Force
```

Depois, sincronize a plataforma Android com `npx cap sync android`.

## Problemas comuns

### A CLI não encontra `www/`

Execute os comandos na raiz `C:\wamp64\www\Metrio` e confirme que `capacitor.config.json` contém `"webDir": "www"` e que `www/index.html` existe.

### Configuração ou arquivos Gradle do Capacitor ausentes

Confirme que as dependências foram instaladas e execute novamente:

```powershell
npm install
npx cap sync android
```

Arquivos como `android/capacitor.settings.gradle` são gerados pelo Capacitor; não os crie ou substitua manualmente sem necessidade. Evite apagar a pasta `android`, pois ela pode conter configurações nativas.

## Fluxo resumido

Depois de alterações em `www/`:

```powershell
Set-Location C:\wamp64\www\Metrio
npx cap sync android
npx cap open android
```

Não é necessário executar `npx cap init` nem `npx cap add android` a cada atualização.

Documentação oficial: https://capacitorjs.com/docs
