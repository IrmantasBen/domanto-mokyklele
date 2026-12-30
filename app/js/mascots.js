// Žaidimo vedliai: Giliukas ir septyniolika draugų. Vaikas išsirenka, kas jam padeda.
// Naujam vedliui dar reikia: kepurės vietos (home-art.js), mėgstamo maisto (home.js), garso (audio.js), balso (tools/guide-voices.json),
// frazių mas:<id> ir prm:<id>:<nr.>, knygelių galininko (book.js, bka:m-<id>) ir kepurės spalvinimui (draw.js).
// Visų piešinių dydis vienodas (120 × 150); .mouth-open rodoma kalbant, .pupil užsimerkia miegant.
import { getState, save } from './store.js';
import { hatOn } from './home-art.js';

const shadow = '<ellipse cx="60" cy="146" rx="34" ry="4" fill="#000" opacity=".12"/>';
const eye = (x, y, dx = 2) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="11" fill="#fff"/><circle class="pupil" cx="${x + dx}" cy="${y + 2}" r="5.5" fill="#2B2B33"/><circle cx="${x + dx + 2}" cy="${y - 1}" r="1.8" fill="#fff"/>`;
const cheeks = (a, b, y) => `<circle cx="${a}" cy="${y}" r="6" fill="#FF7B7B" opacity=".45"/><circle cx="${b}" cy="${y}" r="6" fill="#FF7B7B" opacity=".45"/>`;

const BODY = {
  giliukas: `
  <path d="M20 62 Q18 132 60 142 Q102 132 100 62Z" fill="#D69A58"/>
  <path d="M28 70 Q28 120 56 132" stroke="#EDBE84" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>
  <path d="M10 66 Q10 24 60 20 Q110 24 110 66 Q60 80 10 66Z" fill="#7B4F2C"/>
  <path d="M20 52 L40 36 M32 62 L60 30 M52 68 L82 32 M74 66 L100 40 M26 40 L50 64 M44 30 L76 66 M70 28 L100 58" stroke="#5E3A1E" stroke-width="3" opacity=".55"/>
  <path d="M60 22 Q58 8 70 2" stroke="#5E3A1E" stroke-width="7" fill="none" stroke-linecap="round"/>
  ${eye(45, 94)}${eye(75, 94)}${cheeks(34, 86, 110)}
  <path class="mouth-closed" d="M50 112 Q60 122 70 112" stroke="#6B2E1E" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path class="mouth-open" d="M49 110 Q60 110 71 110 Q68 126 60 126 Q52 126 49 110Z" fill="#6B2E1E"/>`,

  robotas: `
  <path d="M60 24 V10" stroke="#5E718F" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="8" r="6.5" fill="#FF5C5C"/>
  <path d="M34 104 Q14 106 14 124" stroke="#5E718F" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M86 104 Q106 106 106 124" stroke="#5E718F" stroke-width="8" fill="none" stroke-linecap="round"/>
  <circle cx="14" cy="126" r="7" fill="#FFC531"/><circle cx="106" cy="126" r="7" fill="#FFC531"/>
  <rect x="36" y="132" width="18" height="13" rx="5" fill="#5E718F"/><rect x="66" y="132" width="18" height="13" rx="5" fill="#5E718F"/>
  <rect x="30" y="92" width="60" height="44" rx="13" fill="#5AA2EC"/>
  <rect x="42" y="102" width="36" height="22" rx="7" fill="#fff" opacity=".9"/><circle cx="51" cy="113" r="4.5" fill="#FF5C5C"/><circle cx="60" cy="113" r="4.5" fill="#FFC531"/><circle cx="69" cy="113" r="4.5" fill="#22B573"/>
  <rect x="6" y="44" width="12" height="26" rx="6" fill="#5E718F"/><rect x="102" y="44" width="12" height="26" rx="6" fill="#5E718F"/>
  <rect x="14" y="22" width="92" height="70" rx="22" fill="#84BEF7"/>
  <rect x="24" y="31" width="72" height="52" rx="16" fill="#24395C"/>
  <circle cx="44" cy="51" r="10" fill="#8FF5FF"/><circle cx="76" cy="51" r="10" fill="#8FF5FF"/>
  <circle class="pupil" cx="46" cy="52" r="5" fill="#24395C"/><circle class="pupil" cx="78" cy="52" r="5" fill="#24395C"/>
  <path class="mouth-closed" d="M49 69 Q60 77 71 69" stroke="#8FF5FF" stroke-width="4" fill="none" stroke-linecap="round"/>
  <rect class="mouth-open" x="48" y="66" width="24" height="12" rx="6" fill="#8FF5FF"/>`,

  dinozauras: `
  <path d="M82 134 Q118 136 116 98 Q104 116 80 110Z" fill="#46B25C"/>
  <path d="M82 30 L98 26 L94 42 L110 44 L100 58 L112 66 L98 74Z" fill="#FF9F2E"/>
  <ellipse cx="58" cy="112" rx="31" ry="31" fill="#57C46A"/><ellipse cx="54" cy="117" rx="19" ry="22" fill="#DDF6BC"/>
  <ellipse cx="40" cy="140" rx="13" ry="6.5" fill="#46B25C"/><ellipse cx="76" cy="140" rx="13" ry="6.5" fill="#46B25C"/>
  <path d="M30 100 Q18 104 20 114" stroke="#46B25C" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M82 100 Q92 106 88 114" stroke="#46B25C" stroke-width="8" fill="none" stroke-linecap="round"/>
  <ellipse cx="57" cy="52" rx="44" ry="37" fill="#57C46A"/>
  <ellipse cx="50" cy="70" rx="35" ry="20" fill="#8BDD8F"/>
  <circle cx="42" cy="61" r="2.6" fill="#2F7A40"/><circle cx="58" cy="61" r="2.6" fill="#2F7A40"/>
  <circle cx="76" cy="26" r="4" fill="#46B25C"/><circle cx="86" cy="36" r="3" fill="#46B25C"/><circle cx="64" cy="22" r="2.6" fill="#46B25C"/>
  ${eye(38, 41)}${eye(66, 41)}
  <path class="mouth-closed" d="M32 74 Q50 88 70 74" stroke="#2F6B3B" stroke-width="4" fill="none" stroke-linecap="round"/>
  <g class="mouth-open"><path d="M30 72 Q50 74 71 72 Q68 90 50 90 Q34 90 30 72Z" fill="#8C2F2A"/><path d="M36 73 l4 6 4-6z M56 73 l4 6 4-6z" fill="#fff"/></g>`,

  masinyte: `
  <rect x="14" y="112" width="22" height="32" rx="9" fill="#2E3850"/><rect x="84" y="112" width="22" height="32" rx="9" fill="#2E3850"/>
  <path d="M26 66 Q32 20 60 20 Q88 20 94 66Z" fill="#F2343B"/><path d="M35 62 Q40 32 60 32 Q80 32 85 62Z" fill="#BFE8FF"/><path d="M44 58 L56 36" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
  <path d="M52 20 h16 v-6 q-8-6-16 0z" fill="#FFC531"/>
  <ellipse cx="11" cy="60" rx="8" ry="6" fill="#C9242B"/><ellipse cx="109" cy="60" rx="8" ry="6" fill="#C9242B"/>
  <rect x="6" y="58" width="108" height="66" rx="28" fill="#F2343B"/><path d="M52 58 h16 v14 h-16z" fill="#fff" opacity=".9"/>
  <circle cx="32" cy="86" r="16" fill="#FFF6D6" stroke="#C9CEDA" stroke-width="4"/><circle cx="88" cy="86" r="16" fill="#FFF6D6" stroke="#C9CEDA" stroke-width="4"/>
  <circle class="pupil" cx="35" cy="88" r="7" fill="#2B2B33"/><circle class="pupil" cx="85" cy="88" r="7" fill="#2B2B33"/><circle cx="37" cy="85" r="2.2" fill="#fff"/><circle cx="87" cy="85" r="2.2" fill="#fff"/>
  <path class="mouth-closed" d="M50 98 Q60 108 70 98" stroke="#7A1217" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path class="mouth-open" d="M49 95 H71 Q69 111 60 111 Q51 111 49 95Z" fill="#7A1217"/>
  <rect x="14" y="115" width="92" height="11" rx="5.5" fill="#C9CEDA"/>`,

  suniukas: `
  <path d="M88 124 Q112 118 106 96" stroke="#E2A95F" stroke-width="9" fill="none" stroke-linecap="round"/>
  <ellipse cx="60" cy="118" rx="31" ry="27" fill="#E2A95F"/><ellipse cx="60" cy="122" rx="18" ry="20" fill="#FFF4E2"/>
  <ellipse cx="42" cy="140" rx="12" ry="7" fill="#FFF4E2"/><ellipse cx="78" cy="140" rx="12" ry="7" fill="#FFF4E2"/>
  <ellipse cx="60" cy="56" rx="41" ry="37" fill="#E2A95F"/><path d="M60 19 Q92 18 100 50 Q92 70 74 62 Q60 48 60 19Z" fill="#A9692F"/>
  <path d="M28 32 Q4 36 8 72 Q12 92 26 80 Q34 62 36 40Z" fill="#8A5526"/><path d="M92 32 Q116 36 112 72 Q108 92 94 80 Q86 62 84 40Z" fill="#8A5526"/>
  <ellipse cx="60" cy="74" rx="24" ry="17" fill="#FFF4E2"/>
  ${eye(44, 50)}${eye(76, 50)}
  <ellipse cx="60" cy="65" rx="8" ry="6" fill="#2B2B33"/><circle cx="57" cy="63" r="1.8" fill="#fff" opacity=".8"/>
  <path class="mouth-closed" d="M48 76 Q54 84 60 76 Q66 84 72 76" stroke="#6B3A1E" stroke-width="3.6" fill="none" stroke-linecap="round"/>
  <g class="mouth-open"><path d="M48 75 Q60 79 72 75 Q70 90 60 90 Q50 90 48 75Z" fill="#7A2B22"/><path d="M53 84 Q60 78 67 84 Q67 97 60 97 Q53 97 53 84Z" fill="#FF7E93"/></g>
  <path d="M32 90 Q60 106 88 90 L87 99 Q60 113 33 99Z" fill="#3D8BFF"/><circle cx="60" cy="107" r="6" fill="#FFC531"/>`,

  kaciukas: `
  <path d="M86 130 Q116 128 108 98 Q104 86 98 94" stroke="#8D9BB8" stroke-width="9" fill="none" stroke-linecap="round"/>
  <ellipse cx="60" cy="118" rx="30" ry="27" fill="#A6B3CD"/><ellipse cx="60" cy="123" rx="17" ry="19" fill="#fff"/>
  <ellipse cx="43" cy="141" rx="12" ry="6.5" fill="#fff"/><ellipse cx="77" cy="141" rx="12" ry="6.5" fill="#fff"/>
  <path d="M22 48 L20 10 L50 28Z" fill="#A6B3CD"/><path d="M98 48 L100 10 L70 28Z" fill="#A6B3CD"/><path d="M28 38 L27 20 L42 30Z" fill="#FFB3C4"/><path d="M92 38 L93 20 L78 30Z" fill="#FFB3C4"/>
  <ellipse cx="60" cy="60" rx="43" ry="36" fill="#A6B3CD"/>
  <path d="M60 25 V38 M48 27 L50 38 M72 27 L70 38" stroke="#74839F" stroke-width="5" stroke-linecap="round"/><path d="M18 60 L30 62 M20 72 L31 70 M102 60 L90 62 M100 72 L89 70" stroke="#74839F" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="60" cy="77" rx="20" ry="14" fill="#fff"/>
  <ellipse cx="43" cy="56" rx="10" ry="12" fill="#D8F27A"/><ellipse cx="77" cy="56" rx="10" ry="12" fill="#D8F27A"/>
  <ellipse class="pupil" cx="44" cy="57" rx="4.6" ry="8" fill="#2B2B33"/><ellipse class="pupil" cx="76" cy="57" rx="4.6" ry="8" fill="#2B2B33"/><circle cx="46" cy="53" r="2" fill="#fff"/><circle cx="78" cy="53" r="2" fill="#fff"/>
  <path d="M54 69 H66 L60 76Z" fill="#FF7E93"/>
  <path d="M34 76 L8 72 M34 82 L10 86 M86 76 L112 72 M86 82 L110 86" stroke="#74839F" stroke-width="2.4" stroke-linecap="round"/>
  <path class="mouth-closed" d="M50 80 Q55 86 60 79 Q65 86 70 80" stroke="#5B3A4A" stroke-width="3.4" fill="none" stroke-linecap="round"/>
  <path class="mouth-open" d="M51 80 Q60 82 69 80 Q67 93 60 93 Q53 93 51 80Z" fill="#A83248"/>`,

  zuikis: `
  <circle cx="92" cy="128" r="10" fill="#fff"/>
  <path d="M42 42 Q22 6 34 0 Q52 -4 56 38Z" fill="#E6D3C3"/><path d="M78 42 Q98 6 86 0 Q68 -4 64 38Z" fill="#E6D3C3"/>
  <path d="M43 36 Q30 10 36 7 Q46 6 50 35Z" fill="#FFB3C4"/><path d="M77 36 Q90 10 84 7 Q74 6 70 35Z" fill="#FFB3C4"/>
  <ellipse cx="60" cy="119" rx="28" ry="26" fill="#E6D3C3"/><ellipse cx="60" cy="123" rx="17" ry="19" fill="#fff"/>
  <ellipse cx="42" cy="140" rx="14" ry="7" fill="#fff"/><ellipse cx="78" cy="140" rx="14" ry="7" fill="#fff"/>
  <ellipse cx="60" cy="65" rx="40" ry="33" fill="#E6D3C3"/><ellipse cx="60" cy="81" rx="19" ry="13" fill="#fff"/>
  ${eye(44, 59)}${eye(76, 59)}${cheeks(31, 89, 77)}
  <path d="M54 71 H66 L60 78Z" fill="#FF7E93"/>
  <path class="mouth-closed" d="M50 81 Q55 87 60 80 Q65 87 70 81" stroke="#7A4B3A" stroke-width="3.4" fill="none" stroke-linecap="round"/>
  <g class="mouth-open"><path d="M50 81 Q60 83 70 81 Q68 95 60 95 Q52 95 50 81Z" fill="#A83248"/><rect x="55" y="81.500" width="10" height="6.500" rx="1.500" fill="#fff"/></g>
  <path d="M94 88 Q90 78 84 80 M95 88 Q95 76 101 73 M97 89 Q104 80 110 84" stroke="#3FA34D" stroke-width="4.500" fill="none" stroke-linecap="round"/><path d="M87 90 Q96 82 104 92 Q98 112 84 124 Q82 106 87 90Z" fill="#FF8A2B"/><path d="M89 98 l7 2 M87 107 l6 2" stroke="#D96A12" stroke-width="2.200" stroke-linecap="round"/>
  <ellipse cx="85" cy="108" rx="8" ry="6.500" fill="#E6D3C3"/><ellipse cx="34" cy="110" rx="7" ry="10" fill="#E6D3C3"/>`,

  lape: `
  <path d="M82 136 Q124 136 114 92 Q109 76 98 88 Q104 112 80 116Z" fill="#F0803C"/><path d="M114.500 94 Q109 76 98 88 Q101 96 101 103 Q109 98 114.500 94Z" fill="#fff"/>
  <path d="M24 46 L16 6 L52 28Z" fill="#F0803C"/><path d="M96 46 L104 6 L68 28Z" fill="#F0803C"/><path d="M28 36 L24 17 L42 28Z" fill="#6B3A2E"/><path d="M92 36 L96 17 L78 28Z" fill="#6B3A2E"/>
  <ellipse cx="60" cy="118" rx="28" ry="26" fill="#F0803C"/><path d="M60 96 Q80 104 74 128 Q68 142 60 142 Q52 142 46 128 Q40 104 60 96Z" fill="#fff"/>
  <ellipse cx="43" cy="140" rx="12" ry="6.500" fill="#6B3A2E"/><ellipse cx="77" cy="140" rx="12" ry="6.500" fill="#6B3A2E"/>
  <path d="M16 52 Q20 24 60 24 Q100 24 104 52 Q100 78 60 97 Q20 78 16 52Z" fill="#F0803C"/>
  <path d="M16 53 Q38 50 49 64 Q60 72 71 64 Q82 50 104 53 Q100 80 60 97 Q20 80 16 53Z" fill="#fff"/>
  ${eye(42, 53)}${eye(78, 53)}${cheeks(31, 89, 70)}
  <ellipse cx="60" cy="72" rx="7.500" ry="6" fill="#2B2B33"/><circle cx="57.500" cy="70" r="1.800" fill="#fff" opacity=".8"/>
  <path class="mouth-closed" d="M51 80 Q56 86 60 80 Q64 86 69 80" stroke="#6B2E1E" stroke-width="3.400" fill="none" stroke-linecap="round"/>
  <path class="mouth-open" d="M51 80 Q60 82 69 80 Q67 92 60 92 Q53 92 51 80Z" fill="#A83248"/>
  <path d="M36 92 Q60 108 84 92 L84 101 Q60 116 36 101Z" fill="#2FA58E"/><path d="M72 103 L86 100 L88 122 L76 124Z" fill="#2FA58E"/><path d="M75 116 L87.500 114" stroke="#fff" stroke-width="3"/>`,

  meskiukas: `
  <circle cx="27" cy="30" r="15" fill="#9A6536"/><circle cx="93" cy="30" r="15" fill="#9A6536"/><circle cx="28" cy="31" r="8" fill="#E7C49A"/><circle cx="92" cy="31" r="8" fill="#E7C49A"/>
  <ellipse cx="60" cy="117" rx="33" ry="28" fill="#9A6536"/>
  <ellipse cx="36" cy="138" rx="14" ry="9" fill="#9A6536"/><ellipse cx="84" cy="138" rx="14" ry="9" fill="#9A6536"/><ellipse cx="35" cy="139" rx="7" ry="5" fill="#E7C49A"/><ellipse cx="85" cy="139" rx="7" ry="5" fill="#E7C49A"/>
  <ellipse cx="60" cy="58" rx="43" ry="37" fill="#9A6536"/><ellipse cx="60" cy="74" rx="23" ry="17" fill="#E7C49A"/>
  ${eye(44, 53)}${eye(76, 53)}${cheeks(30, 90, 71)}
  <ellipse cx="60" cy="66" rx="8.500" ry="6.500" fill="#2B2B33"/><circle cx="57" cy="64" r="1.900" fill="#fff" opacity=".8"/>
  <path class="mouth-closed" d="M50 77 Q55 84 60 77 Q65 84 70 77" stroke="#6B3A1E" stroke-width="3.600" fill="none" stroke-linecap="round"/>
  <path class="mouth-open" d="M49 76 Q60 79 71 76 Q69 90 60 90 Q51 90 49 76Z" fill="#7A2B22"/>
  <path d="M42 110 H78 Q88 126 77 141 H43 Q32 126 42 110Z" fill="#E8743B"/><path d="M40 103 H80 V112 Q74 112 73 119 Q71 125 68 118 Q67 112 60 113 Q55 113 54 124 Q52 131 49 123 Q48 113 40 112Z" fill="#FFD65A"/>
  <path d="M66 126 q3.500-5 7 0 q0 5-7 9 q-7-4-7-9 q3.500-5 7 0z" fill="#fff"/>
  <ellipse cx="36" cy="118" rx="9" ry="8" fill="#9A6536"/><ellipse cx="84" cy="118" rx="9" ry="8" fill="#9A6536"/>`,

  panda: `
  <circle cx="26" cy="29" r="14" fill="#3A3A4A"/><circle cx="94" cy="29" r="14" fill="#3A3A4A"/>
  <ellipse cx="60" cy="118" rx="32" ry="27" fill="#fff" stroke="#D5D8E2" stroke-width="2"/>
  <path d="M30 104 Q60 88 90 104 Q92 112 88 116 Q60 102 32 116 Q28 112 30 104Z" fill="#3A3A4A"/>
  <ellipse cx="38" cy="138" rx="15" ry="9" fill="#3A3A4A"/><ellipse cx="82" cy="138" rx="15" ry="9" fill="#3A3A4A"/><ellipse cx="37" cy="139" rx="7" ry="4.500" fill="#FFB3C4"/><ellipse cx="83" cy="139" rx="7" ry="4.500" fill="#FFB3C4"/>
  <ellipse cx="60" cy="59" rx="44" ry="37" fill="#fff" stroke="#D5D8E2" stroke-width="2"/>
  <ellipse cx="40" cy="58" rx="14" ry="17" transform="rotate(24 40 58)" fill="#3A3A4A"/><ellipse cx="80" cy="58" rx="14" ry="17" transform="rotate(-24 80 58)" fill="#3A3A4A"/>
  ${eye(42, 56, 1)}${eye(78, 56, -1)}${cheeks(27, 93, 77)}
  <ellipse cx="60" cy="72" rx="7" ry="5" fill="#2B2B33"/>
  <path class="mouth-closed" d="M50 79 Q55 86 60 79 Q65 86 70 79" stroke="#3A3A4A" stroke-width="3.400" fill="none" stroke-linecap="round"/>
  <path class="mouth-open" d="M50 79 Q60 82 70 79 Q68 92 60 92 Q52 92 50 79Z" fill="#A83248"/>
  <path d="M94 146 L102 78" stroke="#57B65A" stroke-width="7" stroke-linecap="round"/><path d="M95 128 h6 M98 108 h6" stroke="#3B8A40" stroke-width="2.600"/><path d="M101 86 Q84 78 80 66 Q98 66 102 84Z M102 82 Q104 66 118 62 Q120 78 103 86Z" fill="#7FD06F"/>
  <ellipse cx="94" cy="116" rx="9" ry="8" fill="#3A3A4A"/><ellipse cx="28" cy="118" rx="8" ry="11" fill="#3A3A4A"/>`,

  pingvinas: `
  <path d="M20 74 Q0 96 8 120 Q20 116 26 98Z" fill="#263E68"/><path d="M100 74 Q120 96 112 120 Q100 116 94 98Z" fill="#263E68"/>
  <ellipse cx="42" cy="141" rx="15" ry="6.500" fill="#FFA51F"/><ellipse cx="78" cy="141" rx="15" ry="6.500" fill="#FFA51F"/>
  <path d="M60 14 Q104 16 102 86 Q102 140 60 140 Q18 140 18 86 Q16 16 60 14Z" fill="#34528A"/>
  <path d="M60 42 Q48 26 33 36 Q21 50 30 72 Q24 86 27 102 Q31 132 60 132 Q89 132 93 102 Q96 86 90 72 Q99 50 87 36 Q72 26 60 42Z" fill="#fff"/>
  ${eye(45, 53)}${eye(75, 53)}${cheeks(35, 85, 71)}
  <path class="mouth-closed" d="M46 68 Q60 58 74 68 Q60 82 46 68Z" fill="#FFA51F"/>
  <g class="mouth-open"><path d="M49 72 Q60 76 71 72 Q68 88 60 88 Q52 88 49 72Z" fill="#E07F0A"/><path d="M46 67 Q60 56 74 67 Q60 76 46 67Z" fill="#FFA51F"/></g>
  <path d="M24 86 Q60 104 96 86 L97 97 Q60 115 23 97Z" fill="#F2343B"/><path d="M36 100 L50 103 L47 126 L34 122Z" fill="#F2343B"/><path d="M36 113 L48.500 116" stroke="#fff" stroke-width="3.400"/>`,

  peleda: `
  <path d="M46 142 v-8 M40 143 v-7 M52 143 v-7 M74 142 v-8 M68 143 v-7 M80 143 v-7" stroke="#F2A71B" stroke-width="5" stroke-linecap="round"/>
  <path d="M20 44 L14 8 Q36 12 48 26Z" fill="#8463B5"/><path d="M100 44 L106 8 Q84 12 72 26Z" fill="#8463B5"/>
  <path d="M60 20 Q106 22 104 88 Q102 138 60 138 Q18 138 16 88 Q14 22 60 20Z" fill="#A081D0"/>
  <path d="M60 84 Q88 86 86 108 Q84 134 60 134 Q36 134 34 108 Q32 86 60 84Z" fill="#F3E8FF"/>
  <path d="M42 100 q6 7 12 0 M54 100 q6 7 12 0 M66 100 q6 7 12 0 M48 112 q6 7 12 0 M60 112 q6 7 12 0 M54 123 q6 7 12 0" stroke="#A081D0" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M17 78 Q4 100 18 126 Q34 116 32 92 Q28 80 17 78Z" fill="#8463B5"/><path d="M103 78 Q116 100 102 126 Q86 116 88 92 Q92 80 103 78Z" fill="#8463B5"/>
  <circle cx="40" cy="58" r="22" fill="#FFF4D6"/><circle cx="80" cy="58" r="22" fill="#FFF4D6"/>
  <circle cx="41" cy="58" r="13" fill="#FFC531"/><circle cx="79" cy="58" r="13" fill="#FFC531"/><circle class="pupil" cx="42" cy="59" r="8" fill="#2B2B33"/><circle class="pupil" cx="78" cy="59" r="8" fill="#2B2B33"/><circle cx="45" cy="55" r="2.600" fill="#fff"/><circle cx="81" cy="55" r="2.600" fill="#fff"/>
  <path class="mouth-closed" d="M52 68 Q60 62 68 68 L60 84Z" fill="#F2851B"/>
  <g class="mouth-open"><path d="M54 74 Q60 78 66 74 L60 90Z" fill="#C9601A"/><path d="M52 68 Q60 61 68 68 L60 78Z" fill="#F2851B"/></g>`,

  varle: `
  <path d="M32 116 Q6 116 14 138 Q28 146 44 138Z" fill="#7DBB35"/><path d="M88 116 Q114 116 106 138 Q92 146 76 138Z" fill="#7DBB35"/>
  <ellipse cx="60" cy="116" rx="31" ry="26" fill="#98D34A"/><ellipse cx="60" cy="120" rx="21" ry="20" fill="#F2FBCB"/>
  <circle cx="35" cy="37" r="18" fill="#98D34A"/><circle cx="85" cy="37" r="18" fill="#98D34A"/>
  <ellipse cx="60" cy="67" rx="48" ry="32" fill="#98D34A"/><path d="M16 74 Q60 112 104 74 Q96 100 60 100 Q24 100 16 74Z" fill="#CDEB8B"/>
  ${eye(35, 36)}${eye(85, 36)}<circle cx="24" cy="67" r="6" fill="#FF9DB0" opacity=".8"/><circle cx="96" cy="67" r="6" fill="#FF9DB0" opacity=".8"/>
  <circle cx="55" cy="58" r="2.200" fill="#4E7F1E"/><circle cx="65" cy="58" r="2.200" fill="#4E7F1E"/><circle cx="60" cy="42" r="3.600" fill="#7DBB35"/><circle cx="50" cy="46" r="2.600" fill="#7DBB35"/><circle cx="71" cy="47" r="2.600" fill="#7DBB35"/>
  <path class="mouth-closed" d="M28 72 Q60 96 92 72" stroke="#3F6B17" stroke-width="4" fill="none" stroke-linecap="round"/>
  <g class="mouth-open"><path d="M28 71 Q60 80 92 71 Q86 98 60 98 Q34 98 28 71Z" fill="#8C2F2A"/><path d="M42 91 Q60 78 78 91 Q70 98 60 98 Q50 98 42 91Z" fill="#FF7E93"/></g>
  <path d="M60 106 L42 97 V115Z M60 106 L78 97 V115Z" fill="#FF5C8A"/><circle cx="60" cy="106" r="5" fill="#C92A72"/>
  <ellipse cx="42" cy="141" rx="13" ry="5" fill="#7DBB35"/><ellipse cx="78" cy="141" rx="13" ry="5" fill="#7DBB35"/>`,

  vienaragis: `
  <path d="M88 120 Q116 112 112 138 Q104 146 98 134 Q92 130 86 130Z" fill="#FF7EB9"/><path d="M96 118 Q118 118 114 138" stroke="#7FD3FF" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M52 32 L62 -8 L72 32Z" fill="#FFD23F"/><path d="M55 22 L69 16 M58 10 L66 6" stroke="#E09A10" stroke-width="2.600" stroke-linecap="round"/>
  <path d="M30 42 L24 12 L48 28Z" fill="#F6F0FF"/><path d="M92 42 L98 12 L74 28Z" fill="#F6F0FF"/><path d="M32 34 L29 20 L41 29Z" fill="#FFB3D9"/><path d="M90 34 L93 20 L81 29Z" fill="#FFB3D9"/>
  <ellipse cx="60" cy="118" rx="29" ry="26" fill="#F6F0FF"/><rect x="34" y="128" width="17" height="15" rx="6" fill="#B79AF0"/><rect x="69" y="128" width="17" height="15" rx="6" fill="#B79AF0"/>
  <path d="M22 56 Q22 26 60 26 Q98 26 98 56 Q98 98 60 98 Q22 98 22 56Z" fill="#F6F0FF"/>
  <path d="M60 26 Q34 20 20 42 Q8 60 18 82 Q6 92 14 108 Q30 104 28 84 Q26 60 46 44 Q56 38 60 26Z" fill="#FF7EB9"/><path d="M52 27 Q30 28 22 48 Q15 64 23 80" stroke="#FFC531" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M57 32 Q38 38 31 54 Q26 66 28 78" stroke="#7FD3FF" stroke-width="5" fill="none" stroke-linecap="round"/>
  <ellipse cx="61" cy="83" rx="24" ry="15" fill="#FFD6EC"/><circle cx="51" cy="78" r="2.400" fill="#C77BA6"/><circle cx="71" cy="78" r="2.400" fill="#C77BA6"/>
  ${eye(45, 60)}${eye(78, 60)}${cheeks(35, 89, 74)}
  <path class="mouth-closed" d="M51 86 Q61 94 71 86" stroke="#A8487F" stroke-width="3.600" fill="none" stroke-linecap="round"/>
  <path class="mouth-open" d="M50 85 Q61 88 72 85 Q70 97 61 97 Q52 97 50 85Z" fill="#A83248"/>
  <path d="M60 108 l3.500 7 8 1 -6 5.500 1.500 8 -7 -4 -7 4 1.500 -8 -6 -5.500 8 -1z" fill="#FFC531"/>`,

  drakonas: `
  <path d="M34 98 Q8 66 2 92 Q8 92 10 101 Q17 99 19 109 Q27 105 34 114Z" fill="#7B4FD0"/><path d="M86 98 Q112 66 118 92 Q112 92 110 101 Q103 99 101 109 Q93 105 86 114Z" fill="#7B4FD0"/>
  <path d="M82 134 Q112 140 112 116 L118 110 L104 108 L106 116 Q104 126 80 118Z" fill="#D63C50"/>
  <path d="M34 38 Q22 22 30 6 Q42 16 48 30Z" fill="#FFD98A"/><path d="M86 38 Q98 22 90 6 Q78 16 72 30Z" fill="#FFD98A"/>
  <path d="M50 28 L60 10 L70 28Z" fill="#7B4FD0"/>
  <ellipse cx="60" cy="116" rx="30" ry="28" fill="#EC5A6B"/><ellipse cx="60" cy="121" rx="19" ry="21" fill="#FFE3A3"/><path d="M44 112 H76 M42 121 H78 M45 130 H75" stroke="#EBB85A" stroke-width="2.600" stroke-linecap="round"/>
  <ellipse cx="41" cy="141" rx="13" ry="6.500" fill="#D63C50"/><ellipse cx="79" cy="141" rx="13" ry="6.500" fill="#D63C50"/>
  <ellipse cx="60" cy="58" rx="42" ry="35" fill="#EC5A6B"/><ellipse cx="60" cy="74" rx="31" ry="18" fill="#F58A96"/>
  <circle cx="50" cy="68" r="2.800" fill="#A82A3E"/><circle cx="70" cy="68" r="2.800" fill="#A82A3E"/>
  ${eye(43, 50)}${eye(77, 50)}${cheeks(26, 94, 66)}
  <path class="mouth-closed" d="M42 78 Q60 92 78 78" stroke="#8C1F33" stroke-width="4" fill="none" stroke-linecap="round"/>
  <g class="mouth-open"><path d="M40 77 Q60 82 80 77 Q76 96 60 96 Q44 96 40 77Z" fill="#7A1A2C"/><path d="M45 78.500 l4 6 4-5z M67 79.500 l4 5 4-6z" fill="#fff"/><path d="M60 98 Q50 90 57 84 Q58 88 61 82 Q70 90 60 98Z" fill="#FFB52E"/></g>
  <path d="M34 102 Q24 106 26 116" stroke="#D63C50" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M86 102 Q96 106 94 116" stroke="#D63C50" stroke-width="8" fill="none" stroke-linecap="round"/>`,

  ateivis: `
  <path d="M44 28 Q36 12 26 8 M76 28 Q84 12 94 8" stroke="#39A999" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="25" cy="7" r="7" fill="#FFC531"/><circle cx="95" cy="7" r="7" fill="#FFC531"/>
  <path d="M42 96 Q38 108 40 116 H80 Q82 108 78 96Z" fill="#5FD3C4"/><path d="M42 106 Q28 104 22 94 M78 106 Q92 104 98 94" stroke="#5FD3C4" stroke-width="8" fill="none" stroke-linecap="round"/>
  <path d="M60 20 Q108 22 104 58 Q98 92 60 98 Q22 92 16 58 Q12 22 60 20Z" fill="#6FE0D0"/>
  <circle cx="60" cy="33" r="3.400" fill="#39A999"/><circle cx="49" cy="30" r="2.600" fill="#39A999"/><circle cx="72" cy="31" r="2.600" fill="#39A999"/>
  <ellipse cx="39" cy="55" rx="13" ry="17" transform="rotate(-16 39 55)" fill="#fff"/><ellipse cx="81" cy="55" rx="13" ry="17" transform="rotate(16 81 55)" fill="#fff"/><circle class="pupil" cx="42" cy="57" r="8.500" fill="#2B2B33"/><circle class="pupil" cx="78" cy="57" r="8.500" fill="#2B2B33"/><circle cx="45" cy="53" r="2.800" fill="#fff"/><circle cx="81" cy="53" r="2.800" fill="#fff"/><circle cx="29" cy="77" r="6" fill="#FF9DB0" opacity=".8"/><circle cx="91" cy="77" r="6" fill="#FF9DB0" opacity=".8"/>
  <path class="mouth-closed" d="M48 80 Q60 90 72 80" stroke="#1F6B62" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path class="mouth-open" d="M47 79 Q60 82 73 79 Q71 94 60 94 Q49 94 47 79Z" fill="#1F6B62"/>
  <ellipse cx="60" cy="126" rx="56" ry="15" fill="#8E9AC0"/><ellipse cx="60" cy="120" rx="42" ry="9" fill="#C6D0EA"/>
  <circle cx="20" cy="128" r="4.500" fill="#FF5C8A"/><circle cx="40" cy="134" r="4.500" fill="#FFC531"/><circle cx="60" cy="136" r="4.500" fill="#22B573"/><circle cx="80" cy="134" r="4.500" fill="#FFC531"/><circle cx="100" cy="128" r="4.500" fill="#FF5C8A"/>`,

  traktorius: `
  <path d="M97 58 V22" stroke="#5E6470" stroke-width="7" stroke-linecap="round"/><path d="M92 20 H102 L106 12" stroke="#5E6470" stroke-width="4" fill="none" stroke-linecap="round"/>
  <rect x="2" y="78" width="30" height="66" rx="14" fill="#3A4256"/><rect x="88" y="78" width="30" height="66" rx="14" fill="#3A4256"/>
  <path d="M4 92 L30 98 M4 106 L30 112 M4 120 L30 126 M116 92 L90 98 M116 106 L90 112 M116 120 L90 126" stroke="#5E6470" stroke-width="4" stroke-linecap="round"/>
  <path d="M28 64 L32 22 H88 L92 64Z" fill="#3E9C4C"/><path d="M36 58 L39 29 H81 L84 58Z" fill="#BFE8FF"/><path d="M46 54 L56 32" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/><rect x="25" y="15" width="70" height="10" rx="5" fill="#2F7F3B"/>
  <rect x="20" y="56" width="80" height="78" rx="20" fill="#4DB55C"/><rect x="50" y="56" width="20" height="10" rx="3" fill="#FFD23F"/>
  <circle cx="36" cy="78" r="14" fill="#FFF6D6" stroke="#FFD23F" stroke-width="4"/><circle cx="84" cy="78" r="14" fill="#FFF6D6" stroke="#FFD23F" stroke-width="4"/>
  <circle class="pupil" cx="39" cy="80" r="6.500" fill="#2B2B33"/><circle class="pupil" cx="81" cy="80" r="6.500" fill="#2B2B33"/><circle cx="41" cy="77" r="2.100" fill="#fff"/><circle cx="83" cy="77" r="2.100" fill="#fff"/>
  <path class="mouth-closed" d="M48 95 Q60 106 72 95" stroke="#1F5229" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path class="mouth-open" d="M47 93 H73 Q71 110 60 110 Q49 110 47 93Z" fill="#1F5229"/>
  <rect x="32" y="113" width="56" height="6" rx="3" fill="#FFD23F"/><rect x="32" y="122" width="56" height="6" rx="3" fill="#FFD23F"/>
  <rect x="30" y="126" width="16" height="18" rx="6" fill="#3A4256"/><rect x="74" y="126" width="16" height="18" rx="6" fill="#3A4256"/>`,

  herojus: `
  <path d="M34 98 Q4 118 8 142 Q22 134 32 142 Q46 132 60 140 Q74 132 88 142 Q98 134 112 142 Q116 118 86 98Z" fill="#E5333B"/>
  <rect x="42" y="124" width="15" height="20" rx="6" fill="#2F6BFF"/><rect x="63" y="124" width="15" height="20" rx="6" fill="#2F6BFF"/><ellipse cx="48" cy="142" rx="11" ry="5.500" fill="#E5333B"/><ellipse cx="72" cy="142" rx="11" ry="5.500" fill="#E5333B"/>
  <path d="M36 98 Q60 88 84 98 L82 130 H38Z" fill="#2F6BFF"/><rect x="37" y="122" width="46" height="8" rx="3" fill="#FFC531"/>
  <path d="M38 102 Q22 106 26 120 M82 102 Q98 106 94 120" stroke="#2F6BFF" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="28" cy="122" r="7" fill="#F7CDA6"/><circle cx="92" cy="122" r="7" fill="#F7CDA6"/>
  <path d="M63 97 L50 111 H58 L55 121 L70 106 H61Z" fill="#FFC531"/>
  <circle cx="23" cy="62" r="7" fill="#F7CDA6"/><circle cx="97" cy="62" r="7" fill="#F7CDA6"/>
  <ellipse cx="60" cy="58" rx="38" ry="36" fill="#F7CDA6"/>
  <path d="M22 56 Q18 18 60 16 Q102 18 98 56 Q92 40 78 36 Q62 46 44 34 Q28 40 22 56Z" fill="#6B4226"/><path d="M52 20 Q58 6 72 10 Q64 14 68 22Z" fill="#6B4226"/>
  <path d="M22 54 Q42 42 60 52 Q78 42 98 54 Q98 70 80 73 Q66 74 60 65 Q54 74 40 73 Q22 70 22 54Z" fill="#E5333B"/>
  <ellipse cx="44" cy="59" rx="9" ry="9.500" fill="#fff"/><ellipse cx="76" cy="59" rx="9" ry="9.500" fill="#fff"/><circle class="pupil" cx="46" cy="60" r="5.500" fill="#2B2B33"/><circle class="pupil" cx="78" cy="60" r="5.500" fill="#2B2B33"/><circle cx="48" cy="57" r="1.800" fill="#fff"/><circle cx="80" cy="57" r="1.800" fill="#fff"/>
  <path class="mouth-closed" d="M48 78 Q60 88 72 78" stroke="#8A3B2A" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path class="mouth-open" d="M47 77 Q60 79 73 77 Q71 91 60 91 Q49 91 47 77Z" fill="#8C2F2A"/>`,
};

// Sąrašas pasirinkimo langui; prisistatymo frazė – mas:<id>, garsas – audio.sfx[id]()
export const MASCOTS = [
  { id: 'giliukas', name: 'Giliukas', color: '#F2C48D' },
  { id: 'robotas', name: 'Robotas Bipas', color: '#A9D3FF' },
  { id: 'dinozauras', name: 'Dinozauras Riaumis', color: '#B5EBB9' },
  { id: 'masinyte', name: 'Mašinytė Žybtė', color: '#FFB9B9' },
  { id: 'suniukas', name: 'Šuniukas Amsis', color: '#FFE0A8' },
  { id: 'kaciukas', name: 'Kačiukas Murklys', color: '#D3DAEA' },
  { id: 'zuikis', name: 'Zuikutis Šuoliukas', color: '#FFD0DA' },
  { id: 'lape', name: 'Laputė Rudutė', color: '#BFEBDD' },
  { id: 'meskiukas', name: 'Meškiukas Medutis', color: '#FFE6A3' },
  { id: 'panda', name: 'Panda Bambukė', color: '#C9EDBE' },
  { id: 'pingvinas', name: 'Pingvinas Ledukas', color: '#BFE6FF' },
  { id: 'peleda', name: 'Pelėda Ūla', color: '#E2D3FA' },
  { id: 'varle', name: 'Varlytė Kvaksė', color: '#A9E3DC' },
  { id: 'vienaragis', name: 'Vienaragė Žvaigždė', color: '#CDBBF7' },
  { id: 'drakonas', name: 'Drakoniukas Liepsnius', color: '#FFD3A6' },
  { id: 'ateivis', name: 'Ateiviukas Zigis', color: '#B9BEF5' },
  { id: 'traktorius', name: 'Traktorius Burzgis', color: '#F6E08E' },
  { id: 'herojus', name: 'Superherojus Žaibas', color: '#A9CBFF' },
];

export const mascotId = () => (BODY[getState().mascot] ? getState().mascot : 'giliukas');
export function chooseMascot(id) { getState().mascot = id; save(); }
export const mascotSVG = (id, hat) => `<svg class="mascot-svg" viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${shadow}${BODY[id]}${hatOn(id, hat)}</svg>`;

export function mascot(cls = '', id = mascotId()) {
  const d = document.createElement('div');
  d.className = 'mascot ' + cls;
  d.dataset.id = id;
  d.innerHTML = mascotSVG(id, id === mascotId() ? getState().home?.hat : null);        // kepurė, pasirinkta namelyje
  return d;
}
