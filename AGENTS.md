# ÉVASION · base de travail

La référence du projet Android est ÉVASION V21.1.22, tag Git `evasion-v21.1.22`, commit `135e914771e86e34f8d68a73e2b5127804c580c3`. Continuer depuis le dernier descendant validé pour conserver les correctifs ultérieurs.

- Une seule application ÉVASION, paquet Android `com.evasion.lab`, signature de mise à jour existante. Les modes Test et Réel des hôtels se règlent dans Mon compte.
- Les sources Android et WebView se trouvent dans `android/app/src/main`. Les tests sont sous `android/lab`. Le workflow de compilation est `.github/workflows/evasion-lab.yml`.
- Pour la création de voyage, vérifier ensemble les routes du client, les méthodes autorisées dans MainActivity, les procédures SQL et les données issues du parcours. Tester la reprise sans doublon.
- Conserver le mode clair, le suivi automatique du téléphone par défaut et les choix manuels. En mode sombre, associer marron prune, marron bordeaux, doré et beige doré avec des contrastes lisibles.
