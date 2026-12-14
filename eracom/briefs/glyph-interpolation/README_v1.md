---
title: "Glyph Interpolation"
toc: false
---

# Glyph Interpolation

## Brief

- 2 glyphes imposés
- créer une interpolation smooth

1

Hauteur de x = 500
Overshoot = 10 (haut, bas)

a = carré
b = rond
c = triangle (pointé vers le bas)

Dessinez ces formes primitives en contour (correctement compensées).

2

Ajouter 3 axes à votre fichier Glyphs :
(Fichier > Informations de la police > Onglet Police)

- Weight
- Width
- Italic

3

Ajouter 3 masters supplémentaires à votre fichier Glyphs (en plus du Regular), nommés comme suit :
(Fichier > Informations de la police > Onglet Masters)

- Bold == Weight (changement de graisse)
- Extended == Width (changement de largeur)
- Italic == Italic (changement d’angle)

Ajuster les valeurs des axes en conséquence (Regular = 0, 0, 0 / Bold = 100, 0, 0 / etc.).

4

Modifiez librement les dessins a-b-c dans chaque master selon l’axe concerné.
Attention à dessiner les tracés correctement pour pour que l’interpolation fonctionne
(Vue > Afficher la compatibilité du masters, Tracé > Corriger le sens du tracé, Tracé > Nettoyer les tracés) :

- sens des contours
- nombre de points
- ordre des formes (outil pour corriger)

5

Exportez votre police en format variable TTF.

6

Animer vos formes dans Font Gauntlet.
www.fontgauntlet.com

Faites une capture video avec Quicktime.
www.support.apple.com/fr-fr/102618
                                         
avec du son
animation ou on voit les axes
animation plus complexe que juste les 3 symboles


## Ressources

✉️ 
📎 
📖

## Objectifs

✅ Obj

## Évaluation

📶 [Auto-évaluation (grille exercice)](../../../evaluation/#exercice)