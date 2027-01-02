import url from '../../../Nankang.png';                  // the build puts the picture itself here (data URL)
export const logoImg = new Image(); export let logoReady = false;
logoImg.addEventListener('load', () => { logoReady = true; });
logoImg.src = url;
