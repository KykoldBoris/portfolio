import '@fontsource-variable/unbounded';
import '@fontsource-variable/manrope';
import './style.css';
import { initI18n } from './i18n.js';
import { initHeroLayout } from './hero-layout.js';
import { initMotion } from './motion.js';
import { initDemo } from './demo.js';

initI18n();
initHeroLayout(); // до анимаций: карточки расставляются раньше, чем начнётся вступление
initMotion();
initDemo();
