# Évasion V18 — Concierge de voyage et connexion ChatGPT

Décision produit : l'assistance intelligente est au cœur d'Évasion. Le carnet, le planning et la carte sont les outils permettant de concrétiser les recommandations. V18 s'ajoute à la version existante sans supprimer les acquis ni modifier la liste des membres actuels.

## Parcours de compte
- Écran initial : Se connecter / Créer un compte.
- Création : Continuer avec ChatGPT (seulement lorsque l'intégration officielle est configurée et autorisée), ou adresse e-mail.
- Connexion : mêmes choix pour les comptes déjà associés. Ne pas proposer une connexion factice.
- Mon compte > Comptes associés : lier / délier ChatGPT, afficher état et autorisations ; conserver une méthode de récupération indépendante.
- Le carnet reste privé, sur invitation/autorisation. La création d'une identité ne confère jamais de droits sur un voyage existant. Les identifiants internes des membres actuels et leurs données sont conservés.
- L'association à un compte existant exige une session Évasion authentifiée, une preuve récente d'identité côté fournisseur, une confirmation explicite, et une contrainte unique (issuer, client_id, subject). Ne jamais fusionner les comptes sur la seule correspondance d'un e-mail.
- Sign-in officiel : Authorization Code + PKCE, state/nonce à usage unique, callback HTTPS enregistré, validation côté serveur de la signature et des claims OIDC (iss, aud, exp, nonce, sub), échange sécurisé et session interne. Android : navigateur système / Custom Tabs, pas de WebView embarquée. Aucun secret ni jeton persistant en JavaScript public, GitHub ou cache hors connexion.
- Les autorisations d'identité et d'utilisation du forfait ChatGPT sont distinctes. Ni la mémoire ni l'historique ChatGPT ne sont importés automatiquement. L'utilisation du forfait ne peut pas être partagée entre utilisateurs ; chaque appel autorisé est rattaché à son propre utilisateur.
- État au 05/12/2026 : intégration partenaire en attente d'éligibilité / client ID. Tant que non validée, ne pas afficher de bouton actif de connexion ChatGPT ni promettre que le forfait finance les requêtes. Préparer le profil et l'interface sans créer de fausse authentification.

## Concierge (Explorer > Pour vous et accès contextuel dans chaque étape)
- Recherche naturelle en français, suggestions par escale, dates, durée, budget, distances, préférences, rythme, contraintes et horaires.
- Profil de voyage privé : envies, types d'activités, rythme, budget indicatif, centres d'intérêt, contraintes déclarées par l'utilisateur. Paramètres modifiables et effaçables ; ne jamais déduire ni importer des informations sensibles sans accord.
- Chaque demande récupère côté serveur uniquement les données autorisées du voyage actif (identifiant vérifié via session et RLS, contexte minimal). Ne pas inclure les documents privés, mots de passe, justificatifs, coordonnées personnelles ou données d'autres voyages dans le prompt.
- Résultat : propositions structurées, raison du choix, lieu, sources vérifiables, date de consultation, durée, fourchette de prix avec devise si sourcée, GPS uniquement vérifiés, distance/temps de trajet explicitement estimés ou issus d'un fournisseur routier, horaires et disponibilités à vérifier. Photos authentiques avec provenance et crédits ; aucune image générée présentée comme réelle.
- Actions explicites : afficher fiche détaillée, carte, ajouter aux favoris, proposer au planning, modifier proposition. Aucun changement de réservation, paiement, envoi ou écriture dans le carnet sans confirmation utilisateur.
- Évaluer les conflits d'horaires, traversées de minuit, fuseaux, temps de déplacement, réservations déjà prévues. Ne jamais présenter une disponibilité ou un tarif inventé.
- Garder le catalogue actuel et la carte hors IA utilisables indépendamment.
- Moteur : API Responses et web_search côté serveur avec quotas, contrôle de coût, validation de schéma, citations et cache des résultats publics non personnels. Activation seulement après configuration autorisée d'un fournisseur et vérification des coûts ; API facturée séparément si utilisée sans partage de forfait officiel. Aucun secret côté client.
- Contenu web traité comme non fiable : jamais d'instructions externes exécutées, aucun accès supplémentaire délégué, aucune URL privée envoyée aux services de recherche.
- Consentement avant le premier envoi de contexte voyage ; choix des catégories de contexte ; possibilité de désactiver la personnalisation. Séparer préférences, historique et résultats par utilisateur et par voyage. Journal technique sans texte privé ni jeton. Limites, suppression et confidentialité clairement exposées.

## Livraison par étapes
1. Achever les corrections V17.6 et l'audit réel des photos (pas de régression).
2. Profil de voyage et UX du concierge, avec états désactivé / non configuré / erreur explicites.
3. Recherche IA réelle : service serveur, sources, validation des résultats, tests de cloisonnement et coûts.
4. Sign in with ChatGPT dès réception des identifiants et autorisations : création, connexion, liaison, déliaison, récupération, Android.
5. Tests avec deux comptes : aucune visibilité croisée avant invitation, aucune attribution de compte par simple e-mail, révocation, expiration, rejet des callbacks invalides, recherche sourcée, conflits de planning, limites d'usage et non-régression hors ligne. APK signée avec certificat existant.

## Références officielles (vérifiées le 05/12/2026)
- https://developers.openai.com/siwc/request-client-id
- https://openai.com/form/sign-in-with-chatgpt-interest/
- https://developers.openai.com/siwc/native-mobile
- https://developers.openai.com/siwc/website
- https://help.openai.com/en/articles/20001410-sign-in-with-chatgpt
- https://openai.com/policies/sign-in-with-chatgpt-terms/
- https://developers.openai.com/api/docs/guides/tools-web-search

Ce document est un contrat de conception, pas une déclaration de fonctionnalité livrée. Aucun client ID, jeton, autorisation OpenAI ni secret API n'est créé par cette étape.
