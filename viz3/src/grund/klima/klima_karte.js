// ===================== planer: the climate of Germany as a coarse map (KLIMAKARTE, data) =====================
// Written by viz3/extra/planer-klima/karte.py from the daily readings of 385 stations (rain: 480), 1996–2025, German Weather Service (DWD) and neighbours, by way of
// NOAA GHCN-Daily. Each field: [value of the letter A, step, change per 100 m of height, letters]; the values are for sea level, from the south west, west to east, then
// north, '~': no station near. How far it is off (each station left out in turn): docs/planer/klima.md
//   tmin  the coldest night of a winter, mean (°C)     kalt  of thirty winters     lf, ff  last and first night with frost, day of the year, mean     lf90  the last one in 9 of 10 years
//   heiss days of 30 °C and more a year     regen  ln(mm a year)     monat  the share of each month in the year's rain, on the coarse grid
//   sonne  hours of sunshine a day, January to December: a + b·(lat − 51) + c·(lon − 10.5) + d·height/100 m + e·(lat − 51)²; from the DWD's normals 1991–2020 of 32 stations
//   sonneOM  what these are to the sunshine of Open-Meteo at 54 stations, by month (that one counts far too much)
/* prettier-ignore */
export const KLIMAKARTE = {
  fein: { lat: 47, lon: 5.5, dlat: 0.5, dlon: 0.75, nx: 15, ny: 18 },
  grob: { lat: 47, lon: 5.5, dlat: 2, dlon: 2.5, nx: 5, ny: 5 },
  tmin: [-17.5, 0.25, -0.2362, '~~eggXKLSP~~Zbb~~decWMLPNMQVZbdccbWSOOPOORUW~ddcbXTRQQPPRS~~dedcZVTRRPNOP~~ddddaXTRQOMM~~~eddcbXTQPNMM~~~fedbYVSQONMLIF~ggeaVTRQPONKHGGfgeaVTRQPPNKIHHeedaXVTRQPOMLK~gecaYXVTQQQPNM~ihfdaYWUSRQPNN~klljfaYWVTSQPO~lprpjdaaZWVWXV~~~urjeegfccgi~~~~~pjfhkighlpst~~~olh~~~~~pstt'],
  kalt: [-30, 0.5, -0.0162, '~~WYZVNOSQ~~YZZ~~WXXUOOQPPSWZZbZXXUROOPQRUVX~caZYVSPPQQRTU~~baZYXUSRRQPRS~~aaZYXVTRRPOP~~~ZYXXXVTRQPPO~~~XXXWVUSRQPOOML~VWXVSRQQPPONMMMVWWTQQPPOONNNNNUVVSRRQPOOOOOO~TUUTSSRQPPQQPP~VWWWVTSRPQQQPP~ZaccZWUSSRQPNO~behhdZXXWUSRRQ~~~kjeccdbXWXZ~~~~~ifdegeaZcgkl~~~ihe~~~~~hlmm'],
  lf: [64, 1, 1.96, '~~dbbhpmgg~~ZYY~~fegjonjiifbZYiihiloonkjhfca~iiiimooomlkig~~kjiiknppooool~~mljiknqsrrrr~~~mnlklprttttt~~~nnnoqsttstuuww~pooruvutrqrtvvutqqtvvvusqsuwvvtuvvvuuutsstuv~puvvuttvwvsrtu~jmpqruvwwvttuu~bXYbiqvvtttstu~ULHLYmsroppljl~~~EJYlnjikkdZ~~~~~RbkkffgfbWUU~~~TYg~~~~~XUUU'],
  lf90: [76, 1, 2.3474, '~~gfejsoff~~bbb~~hhilqojhhecbbiiijnpqpljhfdc~jiijnqrqonmki~~lkjkmprssssro~~onlkmqtvvvvu~~~pponpruwxxww~~~pqqrtvvwwwxxyy~srsvxyxvtstwxwvwuuwyzywtsuxyxwxyyyyxxwvuuwxy~txzzywwxyxvuvw~nqtuvxxzzywvww~gdfjovyxwwwvvv~aUTYisvurstqnp~~~RWirsnnooif~~~~~aipqllmkhedc~~~bfm~~~~~fddd'],
  ff: [282, 1, -1.1405, '~~ikkeTSXW~~ghh~~ghgbUSUUUYehhgfedZWUUVVVZce~gfedZWVVVUUVY~~ffedbYWUTSPPR~~deeecZVSRPNN~~~edddcYURPONO~~~eedcZWTSRQPPON~dfeZVTSSTTSQOOOcedZWUTSTUSPNNOdcbaZYWTTUTRPO~hecbaZXUTTVURQ~mjgfdZXVUVWWUT~qrrpjbYYaZZZYY~ty21rgeghfeghf~~~52qjlqollru~~~~~xplotsqsx268~~~vsn~~~~~3789'],
  heiss: [0, 0.5, -2.296, '~~zzwvw382~~z01~~zzxwvy0xuux00nswwwvuuusstvx~mortttsrrrqqs~~kkmprssrrrppp~~ijknpqrqqqpppq~fghjmnooooppon~acegijkllmnmki~VYacefgiijjjhffSUWZabdfghhihhgOQSVWYadeffffg~JMORTVWZbcccbc~GILNPQSVWXXXWX~FFGIJMOQRRRQQQ~FEDEFHIJKLKJJK~~~CCEFEEFFFEE~~~~~DDDDCDEDDCCB~~~DDD~~~~~CCBB'],
  regen: [5.9915, 0.025, 0.0706, '~~WYYZfaWc~~UUU~~VYWWcaZefdZUUSTVYTPTUVYaabZ~STVYVPONPRUWY~~TUWVTROLLNSVUIFUVVQPROMNMOOJGFTTROOQONOMLHFGGVTSTRQONMLMJIK~WWZZUPOMJKMNNNNZacbWSRNJJLMNNNbbaZXVUQKKLLMN~ccbZXVTQMLLLLL~cdcbZXWSPNMKKK~dcccbbZUQPNLKL~dbbcddaVRQPOMM~~~bbcdaURRQON~~~~~ZacaVQQPOOPP~~~XYbb~~~~OPPP'],
  monat: [
    [0.034, 0.0018, 0.0026, '~KBAAaUPQLbaVSSccbYV~XbZc'],
    [0.034, 0.0018, 0.0017, '~GBAAURMMIZVQNNVVURP~OSSU'],
    [0.034, 0.0018, 0.0012, '~MKNBTRPQMSSRQPNQQQP~JLLN'],
    [0.034, 0.0018, -0.0006, '~ZTRRPQPNNNOOMLKLLKL~HJJH'],
    [0.034, 0.0018, -0.002, '~uzyxjosrxbflkjTWbef~NVWU'],
    [0.034, 0.0018, -0.0019, '~t44-cjqt1ffhntadhml~XfgZ'],
    [0.034, 0.0018, -0.0025, '~v___eq0z7mpy49mpv4_~jppp'],
    [0.034, 0.0018, -0.0015, '~t--_hjru0kkmt1ollns~qptq'],
    [0.034, 0.0018, 0.0003, '~afjoXXabfZZbebfdabd~qfdd'],
    [0.034, 0.0018, 0.0003, '~aSSTgdYVRdcbYUkhecZ~zokl'],
    [0.034, 0.0018, 0.0005, '~WNMOhbWTPcbZWRhcZWV~ldfk'],
    [0.034, 0.0018, 0.002, '~TFDCkbUTLgeZTPhhdYR~hedf'],
  ],
  sonne: [
    [1.652, -0.082, 0.021, 0.047, 0.014],
    [2.711, -0.16, 0.039, 0.007, 0.018],
    [4.119, -0.146, 0.036, -0.051, 0.049],
    [6.167, -0.009, 0.102, -0.08, 0.039],
    [6.968, 0.075, 0.132, -0.106, 0.047],
    [7.356, -0.068, 0.147, -0.138, 0.059],
    [7.338, -0.123, 0.141, -0.112, 0.065],
    [6.913, -0.157, 0.148, -0.089, 0.041],
    [5.348, -0.108, 0.094, -0.069, 0.033],
    [3.523, -0.051, 0.064, -0.001, 0.021],
    [1.799, -0.071, 0.033, 0.043, 0.017],
    [1.384, -0.084, 0.035, 0.047, 0.005],
  ],
  sonneOM: [0.502, 0.521, 0.561, 0.611, 0.63, 0.609, 0.63, 0.634, 0.619, 0.602, 0.496, 0.5],
};
