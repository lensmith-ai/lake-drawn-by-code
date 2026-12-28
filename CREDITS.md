# Credits and licences

No outside library, model file, picture or font is included; the one picture, docs/lake.jpg, was taken from the page's own drawing. The code here was written for this project.

| Technique | From | Licence note |
|---|---|---|
| Value noise with slopes, erosion by slope | Inigo Quilez, https://iquilezles.org/articles/morenoise/ | Method followed, code written here. No licence was found for its code, so none was copied. |
| Ray marching a height field | Inigo Quilez, https://iquilezles.org/articles/terrainmarching/ | Method only, no code copied. |
| Soft shadows by the closest miss | Inigo Quilez, https://iquilezles.org/articles/rmshadows/ | Method only, no code copied. |
| Integer mixing step (fmix32) | Austin Appleby, MurmurHash3, https://github.com/aappleby/smhasher | Public domain (stated in the source file). |
| Tone curve constants | Krzysztof Narkowicz, https://knarkowicz.wordpress.com/2016/01/06/aces-filmic-tone-mapping-curve/ | CC0 or MIT (stated on the page). |
| Octahedral normal packing | Cigolle and others, https://jcgt.org/published/0003/02/01/ | Method only, code written here. |
| Dither pattern (interleaved gradient noise) | Jorge Jimenez, http://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare | One-line formula with its published constants. |

Painting surfaces first and lighting them in a second pass is the common "deferred shading" idea.
