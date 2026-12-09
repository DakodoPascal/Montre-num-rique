# Horloge Marion — PWA

Horloge numérique LCD (HTML / CSS / JavaScript pur) : heure, date, mois, jour, température.
Touchez le nom pour le changer, touchez l'écran pour le rétroéclairage.

## 1. Tester en local
    python3 -m http.server 8000      # puis http://localhost:8000

## 2. Déployer sur GitHub Pages
    git init
    git add .
    git commit -m "Horloge Marion"
    git branch -M main
    git remote add origin https://github.com/VOTRE_COMPTE/horloge-marion.git
    git push -u origin main

Sur GitHub : Settings → Pages → Source : "Deploy from a branch" → Branch : main / (root) → Save.
L'adresse sera : https://VOTRE_COMPTE.github.io/horloge-marion/

## 3. Générer l'APK avec PWABuilder
1. Ouvrez https://www.pwabuilder.com et collez l'adresse GitHub Pages.
2. Cliquez Start, vérifiez le score (manifest + service worker doivent être verts).
3. Package for stores → Android → Generate → téléchargez le .zip.
4. Dans le zip, installez `*.apk` sur le téléphone (autoriser les sources inconnues).
   Gardez le fichier `signing.keystore` et son mot de passe pour les mises à jour.
