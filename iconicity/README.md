---
title: "Iconicité"
toc: true
---

# Iconicité

<!-- toc : générée au commit (toc: false dans le front matter pour la retirer) -->

1. [Figuration-Abstraction](#figuration-abstraction)
2. [Mot-Image](#mot-image)
3. [Isotype](#isotype)
4. [Échelle d’iconicité](#wileman-iconicite)
5. [Icône-Symbole](#icone-symbole)
6. [Sources](#sources)

<!-- /toc -->

|![](https://studioto.github.io/media/iconicity/ecriture/evolution_alphabet.jpg)|
|:---:|
| Hans-Rudolf Lutz, Évolution de l’écriture dans *Ausbildung in typografischer Gestaltung*, 1980  |

## Figuration-Abstraction {#figuration-abstraction}

|![](https://studioto.github.io/media/iconicity/figuration-abstraction/pablo-picasso-etude-taureau.jpg)|
|:---:|
| Pablo Picasso, *Étude de taureau*, 1945-1946 |

|![](https://studioto.github.io/media/iconicity/figuration-abstraction/theo-van-doesburg-vache.png)|
|:---:|
| Theo Van Doesburg, *La vache*, 1918 |

## Mot-Image {#mot-image}

|![](https://studioto.github.io/media/iconicity/mot-image/mots_images_magritte.jpg)|
|:---:|
| René Magritte, *Les mots et les images*, 1929 |

## Isotype {#isotype}

|![](https://studioto.github.io/media/iconicity/isotype/isotypes.jpg)|
|:---:|
| Otto Neurath, Marie Neurath, Gerd Arntz, *Isotype (en anglais : International System Of TYpographic Picture Education, litt. « Système international d’éducation par les images typographiques »)*, 1925 |

|![](https://studioto.github.io/media/iconicity/isotype/isotypes_animals.jpg)|
|:---:|
| Otto Neurath, Marie Neurath, Gerd Arntz, *How Long Do Animals Live ?*, 1939 |

## Échelle d’iconicité {#wileman-iconicite}

|![](https://studioto.github.io/media/iconicity/echelle-iconicite/wileman/iconicite_ralph_e_wileman.gif)|
|:---:|
|![](https://studioto.github.io/media/iconicity/echelle-iconicite/wileman/iconicite_ralph_e_wileman_2.jpg)|
| Ralph E. Wileman, *Échelle d’iconicité* dans *Visual Communication*, 1993 |

|![](https://studioto.github.io/media/iconicity/echelle-iconicite/shoes.jpg){: #abstraction-image}|
|:---:|
|<input id="abstraction-slider" type="range" min="0" max="100" step="1" value="0" aria-label="Niveau d’abstraction">|
| Niveau d’abstraction |

<style>
  /* curseur d'abstraction : flou puis contraste, jusqu'à la silhouette (comme Flou gaussien + Niveaux) */
  #abstraction-image { clip-path: inset(0); }  /* le flou ne déborde pas de l'image */
  .markdown-body #abstraction-slider {
    -webkit-appearance: none;
    appearance: none;
    display: block;
    width: 100%;
    height: 20px;
    margin: 0;
    background: transparent;
    cursor: pointer;
  }
  .markdown-body #abstraction-slider:focus { outline: none; }
  .markdown-body #abstraction-slider::-webkit-slider-runnable-track { height: 2px; background: #d0d7de; }
  .markdown-body #abstraction-slider::-moz-range-track { height: 2px; background: #d0d7de; }
  .markdown-body #abstraction-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    box-sizing: border-box;
    width: 14px;
    height: 14px;
    margin-top: -6px;
    border-radius: 50%;
    background: #1f2328;
    border: 2px solid #1f2328;
  }
  .markdown-body #abstraction-slider::-moz-range-thumb {
    box-sizing: border-box;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #1f2328;
    border: 2px solid #1f2328;
  }
  .markdown-body #abstraction-slider:focus-visible::-webkit-slider-thumb { box-shadow: 0 0 0 3px rgba(9, 105, 218, 0.3); }
  .markdown-body #abstraction-slider:focus-visible::-moz-range-thumb { box-shadow: 0 0 0 3px rgba(9, 105, 218, 0.3); }
</style>

<script>
  (function () {
    var img = document.getElementById("abstraction-image");
    var slider = document.getElementById("abstraction-slider");
    if (!img || !slider) return;

    // flou max : ~3,6 % de la largeur affichée (≈ 50px sur la chaussure dans Photoshop, image de 1080px)
    var BLUR = 0.036;

    function update() {
      var t = slider.value / 100;
      var blur = Math.min(t / 0.7, 1) * BLUR * img.clientWidth;    // 0 → 70 % : le flou monte
      var p = Math.max((t - 0.4) / 0.6, 0);                         // 40 → 100 % : les niveaux se resserrent
      var bright = 1 - p * 0.33;                                    // seuil vers le gris clair (Niveaux : noir 129)
      var contrast = 1 + p * p * 49;                                // jusqu'à un bord net
      img.style.filter = "grayscale(1) blur(" + blur.toFixed(1) + "px) brightness(" + bright.toFixed(3) + ") contrast(" + contrast.toFixed(2) + ")";
    }

    slider.addEventListener("input", update);
    window.addEventListener("resize", update);
    update();
  })();
</script>

1. **Signe pictural (concret)**  
1.1. Photographie  
1.2. Illustration  
2. **Signe graphique (concret-abstrait)**  
2.1. Icône basée sur la silhouette  
2.2. Icône basée sur les propriétés  
2.3. Icône arbitraire  
3. **Signe verbal (abstrait)**  
3.1. Description  
3.2. Nom  

|![](https://studioto.github.io/media/iconicity/echelle-iconicite/moles/iconicite_moles_2.jpg)|
|:---:|
| Abraham Moles, *Échelle d’iconicité*, 1971 dans *Les Images démaquillées* de Claude Cossette, 1983 |

1. **Objet**  
2. Photographie
3. Illustration
4. Dessin / Schéma
5. Pictogramme
6. Diagramme
7. Idéogramme
8. Mot-Image
9. Onomatopée
10. Mot arbitraire
11. Symbole abstrait
12. Symbole tacite

## Icône-Symbole {#icone-symbole}

L’icône est un signe orienté vers l’usage (dénotation), le symbole est un signe orienté vers le sens (connotation).
  

### Signe

|![](https://studioto.github.io/media/iconicity/icone-symbole/1-language_v215.jpg)|
|:---:|
| Le langage est un système de signes permettent d’exprimer des idées, des émotions ou des informations |

### Icône vs Symbole

|![](https://studioto.github.io/media/iconicity/icone-symbole/sigle_symbole.jpg) |
|:---:|
| Sigle (téléphone) vs Symbole (le futur) |

### Valeur symbolique

|![](https://studioto.github.io/media/iconicity/icone-symbole/developpement.jpg) |
|:---:|
| La valeur symbolique d’un signe individuel reste souvent cachée et insignifiante. |

### Séquence de symboles

|![](https://studioto.github.io/media/iconicity/icone-symbole/developpement2.gif) |
|:---:|
| La présentation d’une séquence de signes ou leur confrontation permet cependant de conférer aux signes une valeur narrative, voire figurative. |

<!-- ## Échelle d’iconicité de Moles {#moles-iconicite}

|![](links/1-Language_v2116.jpg)|
|:---:|
| Abraham Moles, *Échelle d’iconicité* |

|:---:|
| Abraham Moles, *Échelle d’iconicité* |

 -->


<!-- #### Sources

- Hans-Rudolf Lutz, *Ausbildung in typografischer Gestaltung*, Zurich: Hans-Rudolf Lutz Verlag, 1980  
- Wileman
- Abraham Moles, *Les sciences de l’imprécis: Échelles d’iconicité*, Paris: Seuil, 1990   
- Adrian Frutiger, *Type Sign Symbol*, Zurich: ABC Verlag, 1980   -->

## Sources

- [Frutiger, Adrian, *Type Sign Symbol*. Zurich : ABC Verlag, 1980](/bibliography/#frutiger-1980)
