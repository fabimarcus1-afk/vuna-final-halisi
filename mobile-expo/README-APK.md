# Vuna Halisi — Guide sans erreur pour générer le fichier `.apk` (Android)

Ce dossier contient le projet **React Native / Expo (SDK 58)** prêt à compiler en `.apk` pour Android.
Il embarque l'application Vuna Halisi avec :
- La gestion native du bouton **Retour** Android ;
- L'autorisation **Caméra** pour le selfie de vérification d'identité Halisi ;
- L'écran d'attente hors-ligne et le thème vert Vuna Halisi (`#104b35`) ;
- Toutes les futures intégrations **Halisi API** automatiquement disponibles dès qu'elles sont activées sur votre serveur.

---

## Étapes exactes sur Kali Linux (ou Ubuntu / Debian)

### 1. Installer Node.js 22 LTS, `unzip` et `git`
```bash
sudo apt update
sudo apt install -y curl unzip git
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v && npm -v
```
*(Sur Windows / macOS, installez Node.js 20 ou 22 LTS depuis https://nodejs.org.)*

### 2. Installer les dépendances et vérifier TypeScript
```bash
npm install
npx tsc --noEmit
```

### 3. Tester immédiatement sur téléphone Android avec Expo Go (optionnel)
```bash
npx expo start
```
Scannez le QR code affiché avec l'application **Expo Go** (Google Play Store).

### 4. Générer le fichier `.apk` installable (build cloud Expo, sans Android Studio)
Créez d'abord un compte gratuit sur https://expo.dev, puis lancez dans ce dossier :
```bash
npx eas-cli login
npx eas-cli build -p android --profile preview
```
- Lors de la première exécution, répondez **`y` (Yes)** quand EAS propose de créer le projet et de générer le **Keystore Android**.
- Si EAS demande un dépôt Git local, exécutez :
  ```bash
  git init && git add . && git commit -m "init"
  npx eas-cli build -p android --profile preview
  ```
- Patientez 5 à 15 minutes pendant la compilation dans le cloud Expo.
- À la fin, ouvrez le **lien de téléchargement `.apk`** affiché dans le terminal sur votre téléphone Android pour installer **Vuna Halisi**.

---

## Changer l'URL du serveur (si vous déployez sur un autre domaine)
Copiez `.env.example` en `.env` et modifiez `EXPO_PUBLIC_APP_URL` avec votre URL HTTPS définitive (n'utilisez jamais `http://localhost:3000`, car un téléphone Android ne peut pas accéder au `localhost` de votre PC).
