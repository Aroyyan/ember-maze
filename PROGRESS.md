# Ember Maze progress

Validation note: this machine has no Docker and this bounty has no local
grade, so each stage is measured with the make.fun CLI `check`, the local
dossier build, and a real Chromium play-test (console errors, controls, and
screenshots). No local score is invented.

| Iterasi | Perubahan | Skor Lokal | Status |
| --- | --- | --- | --- |
| Baseline | Maze prosedural lengkap, exit portal, minimap yang terisi, timer, langkah, keyboard + klik | Check lokal lolos kecuali bundle transkrip; browser 0 error; dossier 328.793 byte | Commit baseline |
| 1 | Braiding membuka 13 loop pada seed uji + gerakan kontinu wall-sliding | Path solusi 38 sel; sliding terbukti; browser 0 error; check lokal sama seperti baseline | Commit iterasi 1 |
| 2 | Fog of war cahaya obor + kunci ember dan pintu keluar terkunci | Kunci seed uji di (9,3), 22 langkah dari start dan 24 ke exit; browser 0 error | Commit iterasi 2 |
| 3 | Palet slate/ember/teal, partikel obor, screen shake ringan, objective HUD | Browser 0 error, kontrol keyboard+mouse bergerak, responsif 900px tanpa overflow | Commit iterasi 3 |
| 4 | Audio prosedural Web Audio untuk langkah, bump, kunci, locked, menang + tombol mute/M | Browser 0 error; mute Sound on → Sound off → Sound on; dossier 352.470 byte | Commit iterasi 4 |
| 5 | Uji browser final + 3 screenshot terbaik (start, tengah game, menang) | 0 console/page/network error; keyboard 0→2 langkah, mouse →5; responsif 900px; screenshot 1280×720, 76–86 KB; dossier deterministik 381.770 byte | Commit iterasi 5 |
