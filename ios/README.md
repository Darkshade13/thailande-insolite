# ÉVASION iOS (essai)

Portage de la version Android 21.1.24. Les fichiers web sont repris de `android/app/src/main/assets/lab` à chaque compilation ;
seul le code natif est propre à iOS. Aucun fichier Android ou web n'est modifié.
Seul changement hors iOS : l'origine autorisée dans les fonctions Supabase.

Compilation : workflow GitHub Actions `ÉVASION — iOS (IPA non signée)`.

## Reste à faire

- Serveur : cette branche autorise `evasion://app` dans les 11 fonctions sous `supabase/functions`.
  Il faut les redéployer (projet `ehdqdnvrqaoctfuhmchd`). Comparer d'abord avec la version en ligne :
  si elle est plus récente, y reporter seulement le bloc `allowIos` et `Deno.serve(allowIos(...))`.
- L'IPA n'est pas signée : la signer avant installation.
- Rien n'a été testé sur un iPhone.
- Pas de politique de confidentialité ni de suppression de compte (nécessaires avant une diffusion publique).
