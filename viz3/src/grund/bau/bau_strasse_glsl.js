// ===================== planer: the skin of a road (STRASSENHAUT, GLSL as text) =====================
// A road that has been driven on and dug up: chips in the binder, pale tracks of the wheels, the seam between two lanes, dirt in the gutter, pieces of newer asphalt with their
// joint of tar, cracks filled with it, now and then a cover in the lane and a gully at the kerb. Reckoned, no picture; what is finer than a pixel melts into its mean.
//   STRASSENHAUT(p) → the function vec3 <p>Strasse( vec3 c, vec2 q, vec3 o, float fw ) for a shader that has the noise <p>H (one cell), <p>N (smooth) and the turn <p>A
//     (one return, at its end: docs/planer/grafik.md)
//     c: the asphalt's colour here, q: metres of the site, o: metres along the road, metres across, half its width (an area: 1, 1, 1), fw: length( fwidth( q ) )
export const STRASSENHAUT = p => `
float ${p}Riss( vec2 q ) { return ${p}N( q * 0.31 + 7.3 ) + 0.16 * ${p}N( q * 2.3 ) - 0.58; }
vec3 ${p}Strasse( vec3 c, vec2 q, vec3 o, float fw ) {
  float k = max( fw, 0.004 ), nah = 1.0 - smoothstep( 0.0015, 0.0085, fw );
  if ( nah > 0.0 ) c *= 1.0 + nah * ( 0.95 * smoothstep( 0.25, 0.75, ${p}N( q * 118.0 ) * ${p}N( ${p}A * q * 73.0 ) ) - 0.13 );
  float s = o.x, d = o.y, h = o.z;
  if ( h >= 1.45 ) {
    // where the wheels run it is worn pale, between them there is oil
    float spur = h > 2.2 ? abs( abs( d ) - 0.5 * h ) : abs( d ), rad = ( spur - 0.76 ) / 0.27, oel = spur / 0.32, unruhe = ${p}N( vec2( s * 0.13, d * 0.9 ) );
    c *= 1.0 + 0.13 * exp( - rad * rad ) * ( 0.5 + unruhe ) - 0.1 * exp( - oel * oel ) * unruhe;
    // newer pieces: a trench from the kerb to the middle, or a larger square of it
    float zelle = floor( s / 23.0 ), z1 = ${p}H( vec2( zelle, 4.7 ) ), z2 = ${p}H( vec2( zelle, 9.2 ) ), z3 = ${p}H( vec2( zelle, 2.9 ) ), seite = z2 > 0.5 ? 1.0 : -1.0;
    vec2 halb = vec2( mix( 0.4, 2.6, z3 * z3 ), h * mix( 0.36, 0.62, fract( z1 * 7.0 ) ) ), r = halb - abs( vec2( s - ( zelle + 0.3 + 0.4 * fract( z2 * 5.0 ) ) * 23.0, d - seite * ( h - halb.y ) ) );
    float innen = min( r.x, r.y ) + 0.012 * ( ${p}N( q * 6.0 ) - 0.5 ), da = step( 0.42, z1 ), neu = da * smoothstep( - k, k, innen );
    c = mix( c, c * mix( 0.62, 0.86, z3 ), neu );
    float teer = da * ( 1.0 - smoothstep( 0.016, 0.016 + k, abs( innen ) ) ) * min( 1.0, 0.032 / k );
    // the seam of the two lanes; cracks filled with tar here and there
    if ( h > 2.2 ) teer = max( teer, 0.75 * ( 1.0 - neu ) * ( 1.0 - smoothstep( 0.006, 0.006 + k, abs( d + 0.05 * ( ${p}N( vec2( s * 0.8, 1.3 ) ) - 0.5 ) ) ) ) * min( 1.0, 0.012 / k ) );
    float wo = smoothstep( 0.62, 0.7, ${p}N( q * 0.09 + 31.0 ) ) * ( 1.0 - neu );
    if ( wo > 0.0 ) {
      float r0 = ${p}Riss( q ), steil = max( length( vec2( ${p}Riss( q + vec2( 0.05, 0.0 ) ), ${p}Riss( q + vec2( 0.0, 0.05 ) ) ) - r0 ) / 0.05, 0.05 );
      teer = max( teer, 0.8 * wo * ( 1.0 - smoothstep( 0.012, 0.012 + k, abs( r0 ) / steil ) ) * min( 1.0, 0.024 / k ) );
    }
    c = mix( c, vec3( 0.022, 0.022, 0.024 ), 0.8 * teer );
    // the gutter
    c = mix( c, vec3( 0.105, 0.093, 0.062 ), 0.5 * smoothstep( 0.5, 0.0, h - abs( d ) + 0.25 * ( ${p}N( vec2( s * 1.7, 3.0 ) ) - 0.5 ) ) );
    float fern = 1.0 - smoothstep( 0.03, 0.12, fw );
    if ( fern > 0.0 && h >= 1.9 ) {
      // a cover of cast iron with concrete in it, every 46 m
      vec2 u = vec2( s - ( floor( s / 46.0 ) + 0.37 ) * 46.0, d - 0.22 * h );
      float l = length( u );
      if ( l < 0.5 ) {
        float w = atan( u.y, u.x ) * 8.0 / 3.14159, loch = 1.0 - smoothstep( 0.016, 0.016 + k, length( vec2( ( fract( w ) - 0.5 ) * l * 0.3927, l - 0.245 ) ) );
        vec3 e = mix( vec3( 0.21, 0.2, 0.185 ) * ( 0.8 + 0.4 * ${p}N( q * 37.0 ) ), vec3( 0.075, 0.062, 0.052 ) * ( 0.8 + 0.5 * ${p}N( q * 60.0 ) ), smoothstep( 0.2 - k, 0.2 + k, l ) );
        e = mix( e, vec3( 0.008 ), max( loch, ( 1.0 - smoothstep( 0.004, 0.004 + k, abs( l - 0.305 ) ) ) * min( 1.0, 0.012 / k ) ) );
        c = mix( c, e, fern * ( 1.0 - smoothstep( 0.385 - k, 0.385 + k, l ) ) );
      }
      // a gully with its bars, every 31 m, now on this side, now on the other
      float g = floor( s / 31.0 ), ss = mod( g, 2.0 ) > 0.5 ? 1.0 : -1.0;
      vec2 v = vec2( s - ( g + 0.61 ) * 31.0, h - 0.19 - ss * d ), n = vec2( 0.25, 0.16 ) - abs( v );
      float drin = smoothstep( - k, k, min( n.x, n.y ) );
      if ( drin > 0.0 ) {
        float stab = smoothstep( 0.3, 0.3 + k / 0.055, abs( fract( v.x / 0.055 ) - 0.5 ) * 2.0 ), rahmen = 1.0 - smoothstep( 0.03, 0.03 + k, min( n.x, n.y ) );
        c = mix( c, mix( vec3( 0.006 ), vec3( 0.085, 0.072, 0.06 ), max( mix( stab, 0.55, smoothstep( 0.02, 0.05, fw ) ), rahmen ) ), fern * drin );
      }
    }
  }
  return c;
}
`;
