/* ==========================================================
   SortWise — scene artwork for Clean the Street
   Each scene is SVG markup for a 360x560 canvas. The backdrop
   fills y 0–210 and the ground (where trash lies) y 208–444.
   The bin station (y 446+) is shared by every scene.
   ========================================================== */

window.SortWiseScenes = {

  street: `
    <defs>
      <linearGradient id="sk-st" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe0ef"/><stop offset="1" stop-color="#f7f3e8"/></linearGradient>
      <pattern id="win-st" width="14" height="16" patternUnits="userSpaceOnUse"><rect x="3" y="4" width="7" height="8" rx="1" fill="#fff" opacity=".65"/></pattern>
    </defs>
    <rect width="360" height="210" fill="url(#sk-st)"/>
    <circle cx="300" cy="46" r="22" fill="#F2C94C" opacity=".9"/>
    <ellipse cx="70" cy="44" rx="30" ry="9" fill="#fff" opacity=".8"/><ellipse cx="92" cy="38" rx="20" ry="8" fill="#fff" opacity=".8"/>
    <rect x="0" y="105" width="70" height="105" fill="#c9d8c5"/><rect x="0" y="105" width="70" height="105" fill="url(#win-st)"/>
    <rect x="62" y="72" width="82" height="138" fill="#e3cfa8"/><rect x="62" y="72" width="82" height="138" fill="url(#win-st)"/>
    <rect x="146" y="98" width="72" height="112" fill="#b9cfe0"/><rect x="146" y="98" width="72" height="112" fill="url(#win-st)"/>
    <rect x="212" y="62" width="70" height="148" fill="#d9c2b0"/><rect x="212" y="62" width="70" height="148" fill="url(#win-st)"/>
    <rect x="276" y="92" width="84" height="118" fill="#cfdcc0"/><rect x="276" y="92" width="84" height="118" fill="url(#win-st)"/>
    <rect x="20" y="150" width="8" height="64" fill="#7a5a3a"/><circle cx="24" cy="140" r="26" fill="#6BA368"/><circle cx="40" cy="152" r="18" fill="#5c9559"/>
    <rect x="333" y="120" width="5" height="92" fill="#3d4a42"/><rect x="322" y="116" width="26" height="7" rx="3" fill="#3d4a42"/>
    <rect y="208" width="360" height="236" fill="#e8e1cd"/>
    <g stroke="#d8cfb6" stroke-width="2"><path d="M0 248H360M0 288H360M0 328H360M0 368H360M0 408H360"/><path d="M60 208V248M150 248V288M250 288V328M90 328V368M200 368V408M300 408V444"/></g>
    <rect y="438" width="360" height="9" fill="#cbbf9f"/>`,

  kitchen: `
    <defs>
      <pattern id="tile-ki" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#f6ecd2"/><path d="M0 0H24V24" fill="none" stroke="#e5d6b0" stroke-width="1.5"/></pattern>
      <pattern id="floor-ki" width="48" height="48" patternUnits="userSpaceOnUse"><rect width="48" height="48" fill="#ead8ad"/><rect width="24" height="24" fill="#dcc794"/><rect x="24" y="24" width="24" height="24" fill="#dcc794"/></pattern>
    </defs>
    <rect width="360" height="210" fill="url(#tile-ki)"/>
    <rect x="136" y="28" width="88" height="74" rx="6" fill="#bfe0ef" stroke="#a8814f" stroke-width="5"/><path d="M180 28V102M136 65H224" stroke="#a8814f" stroke-width="4"/>
    <rect x="12" y="66" width="104" height="6" fill="#a8814f"/>
    <rect x="20" y="42" width="20" height="24" rx="4" fill="#E0A526"/><rect x="46" y="38" width="22" height="28" rx="4" fill="#D9623B"/><rect x="74" y="46" width="30" height="20" rx="4" fill="#6BA368"/>
    <path d="M254 0V34M294 0V26M334 0V40" stroke="#6b5b4a" stroke-width="2"/>
    <ellipse cx="254" cy="44" rx="16" ry="10" fill="#4a4a46"/><ellipse cx="294" cy="36" rx="14" ry="9" fill="#6b6b66"/><ellipse cx="334" cy="50" rx="17" ry="10" fill="#4a4a46"/>
    <rect y="146" width="360" height="64" fill="#c79a63"/><rect y="146" width="360" height="9" fill="#a8814f"/>
    <path d="M90 160V204M180 160V204M270 160V204" stroke="#a8814f" stroke-width="2"/>
    <circle cx="84" cy="182" r="3" fill="#7a5a3a"/><circle cx="96" cy="182" r="3" fill="#7a5a3a"/><circle cx="174" cy="182" r="3" fill="#7a5a3a"/><circle cx="186" cy="182" r="3" fill="#7a5a3a"/>
    <rect y="208" width="360" height="236" fill="url(#floor-ki)"/>
    <rect y="438" width="360" height="9" fill="#b89a62"/>`,

  school: `
    <defs>
      <pattern id="floor-sc" width="360" height="30" patternUnits="userSpaceOnUse"><rect width="360" height="30" fill="#dcc9a0"/><path d="M0 29H360" stroke="#c9b283" stroke-width="2"/></pattern>
    </defs>
    <rect width="360" height="210" fill="#f4e8b8"/>
    <rect x="50" y="34" width="260" height="112" rx="6" fill="#2F5240" stroke="#a8814f" stroke-width="7"/>
    <path d="M72 60q18-12 36 0t36 0M72 92h90M72 112h60" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".85"/>
    <circle cx="250" cy="82" r="18" fill="none" stroke="#F2C94C" stroke-width="3" opacity=".9"/><path d="M240 100l-6 14M260 100l6 14" stroke="#fff" stroke-width="3" opacity=".8"/>
    <rect x="50" y="146" width="260" height="8" fill="#a8814f"/><rect x="80" y="141" width="30" height="5" rx="2" fill="#fff"/>
    <circle cx="180" cy="16" r="11" fill="#fff" stroke="#6b5b4a" stroke-width="3"/><path d="M180 16V9M180 16l5 3" stroke="#6b5b4a" stroke-width="2"/>
    <rect x="8" y="50" width="30" height="48" fill="#bfe0ef" stroke="#a8814f" stroke-width="4"/><rect x="322" y="50" width="30" height="48" fill="#bfe0ef" stroke="#a8814f" stroke-width="4"/>
    <rect x="12" y="168" width="64" height="40" rx="4" fill="#a8814f"/><rect x="284" y="168" width="64" height="40" rx="4" fill="#a8814f"/>
    <rect x="22" y="160" width="14" height="10" fill="#D9623B"/><rect x="40" y="160" width="14" height="10" fill="#4A86C5"/>
    <rect y="208" width="360" height="236" fill="url(#floor-sc)"/>
    <rect y="438" width="360" height="9" fill="#b89a62"/>`,

  park: `
    <defs><linearGradient id="sk-pa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#aedcf0"/><stop offset="1" stop-color="#eaf6e4"/></linearGradient></defs>
    <rect width="360" height="210" fill="url(#sk-pa)"/>
    <circle cx="58" cy="44" r="20" fill="#F2C94C" opacity=".9"/>
    <ellipse cx="230" cy="40" rx="34" ry="9" fill="#fff" opacity=".85"/><ellipse cx="256" cy="33" rx="22" ry="8" fill="#fff" opacity=".85"/>
    <ellipse cx="90" cy="190" rx="130" ry="54" fill="#b5d99c"/><ellipse cx="290" cy="196" rx="140" ry="60" fill="#a3cf88"/>
    <rect x="236" y="120" width="9" height="70" fill="#7a5a3a"/><circle cx="240" cy="104" r="34" fill="#5c9559"/><circle cx="262" cy="122" r="22" fill="#6BA368"/>
    <rect x="48" y="138" width="8" height="56" fill="#7a5a3a"/><circle cx="52" cy="126" r="26" fill="#6BA368"/>
    <rect y="206" width="360" height="238" fill="#a8d68f"/>
    <path d="M120 444C130 380 80 340 150 300C230 260 200 230 230 208L290 208C270 240 300 280 230 330C170 370 200 410 220 444Z" fill="#ecdcb4"/>
    <g fill="#fff"><circle cx="30" cy="260" r="4"/><circle cx="320" cy="350" r="4"/><circle cx="60" cy="400" r="4"/><circle cx="300" cy="260" r="4"/></g>
    <g fill="#F2C94C"><circle cx="40" cy="320" r="4"/><circle cx="330" cy="420" r="4"/><circle cx="80" cy="240" r="4"/></g>
    <rect x="8" y="228" width="48" height="8" rx="3" fill="#8a6a45"/><path d="M14 236v14M50 236v14" stroke="#6b5b4a" stroke-width="4"/>
    <rect y="438" width="360" height="9" fill="#86b872"/>`,

  beach: `
    <defs><linearGradient id="sk-be" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd8ee"/><stop offset="1" stop-color="#e6f5f5"/></linearGradient></defs>
    <rect width="360" height="210" fill="url(#sk-be)"/>
    <circle cx="300" cy="50" r="24" fill="#F2C94C"/>
    <ellipse cx="90" cy="48" rx="32" ry="9" fill="#fff" opacity=".85"/><ellipse cx="116" cy="41" rx="20" ry="8" fill="#fff" opacity=".85"/>
    <rect y="112" width="360" height="98" fill="#58acd0"/><rect y="112" width="360" height="6" fill="#8fd0e6"/>
    <path d="M0 140q22-8 45 0t45 0t45 0t45 0t45 0t45 0t45 0t45 0M0 172q22-8 45 0t45 0t45 0t45 0t45 0t45 0t45 0t45 0" stroke="#fff" stroke-width="3" fill="none" opacity=".6"/>
    <path d="M214 132l24-16v16z" fill="#fff"/><rect x="208" y="132" width="36" height="7" rx="2" fill="#D9623B"/>
    <rect y="206" width="360" height="238" fill="#f1deb0"/>
    <path d="M0 214q40 12 90 0t90 4t90-4t90 6V230H0z" fill="#f7ecc9" opacity=".9"/>
    <g fill="#e2c88c"><circle cx="40" cy="270" r="3"/><circle cx="120" cy="330" r="3"/><circle cx="280" cy="290" r="3"/><circle cx="220" cy="400" r="3"/><circle cx="70" cy="410" r="3"/></g>
    <rect x="300" y="236" width="5" height="80" fill="#7a5a3a"/><path d="M264 244q36-42 72 0z" fill="#D9623B"/><path d="M282 244q18-42 36 0z" fill="#fff" opacity=".8"/>
    <path d="M30 380l10-16 10 16z" fill="#f2a4b8"/>
    <rect y="438" width="360" height="9" fill="#d9c18a"/>`,

  market: `
    <defs>
      <pattern id="cob-ma" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#dccfb3"/><circle cx="8" cy="8" r="6" fill="#cfc0a0"/><circle cx="23" cy="22" r="6" fill="#cfc0a0"/></pattern>
    </defs>
    <rect width="360" height="210" fill="#f6e9c9"/>
    <g><rect x="0" y="20" width="60" height="44" fill="#D9623B"/><rect x="60" y="20" width="60" height="44" fill="#fffdf7"/><rect x="120" y="20" width="60" height="44" fill="#D9623B"/><rect x="180" y="20" width="60" height="44" fill="#fffdf7"/><rect x="240" y="20" width="60" height="44" fill="#D9623B"/><rect x="300" y="20" width="60" height="44" fill="#fffdf7"/></g>
    <path d="M0 64q15 14 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0" fill="#D9623B" opacity=".9"/>
    <rect x="14" y="120" width="102" height="56" rx="4" fill="#a8814f"/><rect x="14" y="116" width="102" height="8" fill="#8a6a45"/>
    <circle cx="36" cy="112" r="9" fill="#D9623B"/><circle cx="56" cy="110" r="9" fill="#E0A526"/><circle cx="76" cy="112" r="9" fill="#6BA368"/><circle cx="96" cy="110" r="9" fill="#D9623B"/>
    <rect x="130" y="130" width="100" height="46" rx="4" fill="#c79a63"/><rect x="130" y="126" width="100" height="8" fill="#a8814f"/>
    <ellipse cx="156" cy="122" rx="12" ry="8" fill="#6BA368"/><ellipse cx="186" cy="122" rx="12" ry="8" fill="#8fc27a"/><ellipse cx="214" cy="122" rx="10" ry="8" fill="#E0A526"/>
    <rect x="246" y="118" width="100" height="58" rx="4" fill="#a8814f"/><rect x="246" y="114" width="100" height="8" fill="#8a6a45"/>
    <circle cx="268" cy="106" r="9" fill="#E0A526"/><circle cx="290" cy="106" r="9" fill="#E0A526"/><circle cx="312" cy="106" r="9" fill="#f2a4b8"/><circle cx="334" cy="106" r="8" fill="#6BA368"/>
    <rect x="104" y="78" width="152" height="22" rx="6" fill="#fffdf7" stroke="#2F5240" stroke-width="3"/><path d="M120 89h120" stroke="#2F5240" stroke-width="3" stroke-linecap="round" stroke-dasharray="14 8"/>
    <rect y="208" width="360" height="236" fill="url(#cob-ma)"/>
    <rect y="438" width="360" height="9" fill="#bfae86"/>`,

  bedroom: `
    <defs>
      <pattern id="floor-be" width="360" height="34" patternUnits="userSpaceOnUse"><rect width="360" height="34" fill="#dbbd8f"/><path d="M0 33H360" stroke="#c4a374" stroke-width="2"/></pattern>
    </defs>
    <rect width="360" height="210" fill="#e9e0f3"/>
    <rect x="138" y="26" width="84" height="80" rx="6" fill="#26335e" stroke="#a8814f" stroke-width="5"/><path d="M180 26V106M138 66H222" stroke="#a8814f" stroke-width="4"/>
    <circle cx="160" cy="48" r="10" fill="#F2C94C"/><circle cx="165" cy="45" r="9" fill="#26335e"/>
    <g fill="#fff"><circle cx="198" cy="44" r="1.8"/><circle cx="208" cy="84" r="1.8"/><circle cx="152" cy="88" r="1.8"/></g>
    <rect x="10" y="40" width="52" height="68" rx="4" fill="#f2a4b8"/><path d="M20 90l14-22 10 14 8-10 10 18z" fill="#fff" opacity=".8"/><circle cx="46" cy="58" r="6" fill="#F2C94C"/>
    <rect x="8" y="136" width="124" height="70" rx="8" fill="#6aa0cf"/><rect x="8" y="120" width="40" height="34" rx="10" fill="#fffdf7"/><rect x="8" y="160" width="124" height="46" fill="#4A86C5"/>
    <rect x="250" y="146" width="100" height="10" fill="#a8814f"/><rect x="258" y="156" width="8" height="52" fill="#8a6a45"/><rect x="334" y="156" width="8" height="52" fill="#8a6a45"/>
    <path d="M296 146l-6-34h30l-6 34z" fill="#F2C94C"/><rect x="302" y="146" width="4" height="0" fill="#555"/>
    <rect x="264" y="124" width="26" height="22" rx="2" fill="#2d3a36"/><rect x="267" y="127" width="20" height="14" fill="#9fd3e8"/>
    <rect y="208" width="360" height="236" fill="url(#floor-be)"/>
    <ellipse cx="180" cy="330" rx="140" ry="70" fill="#c98b8b" opacity=".55"/><ellipse cx="180" cy="330" rx="104" ry="48" fill="#e2b0b0" opacity=".5"/>
    <rect y="438" width="360" height="9" fill="#b89a62"/>`
};

// Shared bin station strip under every scene
window.SortWiseStation = `
  <rect y="446" width="360" height="114" fill="#2F5240"/>
  <rect y="446" width="360" height="4" fill="#3f6b52"/>`;
