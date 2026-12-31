# ÉVASION iOS (essai)

Portage de la version Android 21.1.24. Les fichiers web sont repris de `android/app/src/main/assets/lab` à chaque compilation ;
seul le code natif est propre à iOS. Aucun fichier Android ou web n'est modifié.

Compilation : workflow GitHub Actions `ÉVASION — iOS (IPA non signée)`.

## Reste à faire

- Serveur : les fonctions Supabase n'acceptent que l'origine `https://appassets.androidplatform.net`.
  Il faut y autoriser aussi `evasion://app`, puis les redéployer. Sans cela, documents, recherches et suggestions échouent sur iPhone.
- L'IPA n'est pas signée : la signer avant installation.
- Rien n'a été testé sur un iPhone.
- Pas de politique de confidentialité ni de suppression de compte (nécessaires avant une diffusion publique).
