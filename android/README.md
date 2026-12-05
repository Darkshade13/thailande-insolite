# Évasion Android — aperçu 1.0

Aperçu installable distinct de la PWA. Même carnet HTTPS, interface WebView cloisonnée, notifications Android natives (nom Évasion), test immédiat et différé. Le bridge n'accepte que l'origine du carnet et la frame principale, et n'enregistre aucun titre ni contenu du voyage. Aucune clé serveur incorporée.

Les rappels natifs locaux doivent être synchronisés par le carnet. Le test différé ne dépend ni de Firebase ni d'un navigateur. Les alarmes peuvent être retardées si Android n'autorise pas les alarmes exactes. Un arrêt forcé Android bloque les alarmes jusqu'à réouverture. Le vrai push natif requiert une configuration Firebase/FCM et un serveur dédié ; cette préversion n'implémente pas ce push. Les copies hors ligne et sessions du navigateur ne sont pas migrées automatiquement.

La signature de préversion est temporaire, propre au runner ; ne pas utiliser en production. Une clé de signature durable, conservée hors du dépôt, sera nécessaire pour les mises à jour. Pas de secrets ou de données privées dans le dépôt. Le débogage WebView et la sauvegarde Android sont désactivés.

Construction : JDK 17, SDK 35, Gradle 8.11.1, `gradle -p android :app:assemblePreview`. Copier `private-carnet/evasion-icon-512.png` dans `android/app/src/main/res/drawable/evasion_logo.png` avant compilation.
