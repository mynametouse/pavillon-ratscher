// ===================== natur-baeume (22.12.2026): how leaves take the light (BAUMLICHT) =====================
// The leaf material of the tree kit (garden/trees.js buildTreeKind), a few lines in its fragment shader before anything else patches it. It
// takes the place of the material as it was – the same number of shader programs, no texture, no uniform more:
//   the normal    a card is seen from both sides, but the normal of a leaf is the crown's there (garden/baum_krone.js): three turned it round on
//                 every card seen from behind – half of the leaves on the sunny side were dark, half of those in the shade bright, and the
//                 crown was a flat grey
//   through       leaves let light through: looking towards the sun the crown's edge glows yellow-green, and the side away from the sun is not
//                 dead (the sun's shadow map still counts: only leaves the sun reaches)
//   afar          the picture's colour is taken out of the premultiplied texel (see BILD)
//   sheen         the sky's reflection on thousands of small leaves is a grey veil: a third of it is left, and what comes from around is a
//                 little greener (light that has been in other leaves before)
// The numbers were set by eye against photos of trees in June, in the shade, against the evening sun (docs/features/natur-baeume.md).
//   BAUMLICHT.blatt(mat)   patches a MeshStandardMaterial with vertexColors, returns it
export const BAUMLICHT = (() => {
  const NORMAL = `#include <normal_fragment_begin>
#ifndef FLAT_SHADED
  normal = normalize( vNormal );
  nonPerturbedNormal = normal;
#endif`;
  // the leaf pictures come premultiplied (eztree/textures.js): divided by how much leaf there is in a texel they keep their colour from afar too –
  // before, the small mip levels mixed the clear ground in as black and a crown 50 m away was half as bright as near by
  const BILD = `#include <map_fragment>
  diffuseColor.rgb /= max( diffuseColor.a, 0.12 );`;
  const DURCH = `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
  { // the sun is the last light three goes through: directLight holds its direction and what the shadows leave of it
    float nbV = saturate( - dot( geometryViewDir, directLight.direction ) ), nbN = saturate( 0.35 - dot( normal, directLight.direction ) );
    reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3( 1.3, 1.16, 0.34 ) * ( 0.62 * nbV * nbV * nbV + 0.3 * nbN ) * RECIPROCAL_PI;
  }
#endif
  reflectedLight.indirectDiffuse *= vec3( 1.08, 1.14, 0.92 );
  reflectedLight.indirectSpecular *= 0.34;
  reflectedLight.directSpecular *= 0.5;`;
  function blatt(m) {
    const prev = m.onBeforeCompile,
      key = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null;
    m.onBeforeCompile = (sh, r) => {
      if (prev) prev.call(m, sh, r);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <map_fragment>', BILD)
        .replace('#include <normal_fragment_begin>', NORMAL)
        .replace('#include <lights_fragment_end>', DURCH);
    };
    m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|laub';
    return m;
  }
  return { blatt, BILD, NORMAL, DURCH };
})();
