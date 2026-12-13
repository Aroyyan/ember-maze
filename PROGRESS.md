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
