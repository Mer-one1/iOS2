# ilicosCloud iOS (Expo Go)

Application iOS React Native / Expo (SDK 53) pour tester **ilicosCloud** directement dans **Expo Go** sur iPhone.

## Lancer le projet dans Expo Go

```bash
cd iOS
npm install
npx expo start
```

Scannez le QR code affiché dans le terminal avec l'appareil photo de votre iPhone (ou depuis **Expo Go**).

## Fonctionnalités incluses dans cette version Expo Go

- Configuration et vérification du serveur ilicosCloud (`/api/mobile/ping`, pré-rempli avec `ilicos.ai.studio`)
- Authentification résident, mémorisation sécurisée des identifiants (`expo-secure-store`), gestion session unique (`SESSION_REPLACED`), et changement de mot de passe
- Ouverture de porte à distance et contrôle d'ascenseur par étage (`/api/mobile/devices/{id}/unlock`)
- Aperçu caméra par captures HTTP périodiques (`snapshotUrl`)
- Suivi des charges / paiements et justificatifs
- Messagerie de la résidence avec filtrage, lecture et suppression
- Journal d'activité local persistant et paramètres

## Fonctionnalités reportées à la build native iOS

- Flux vidéo RTSP direct
- Appels audio SIP bidirectionnels / sonnette entrante
- Émulation de badge NFC (Apple HCE)
