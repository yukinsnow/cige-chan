import { ui } from '../core/state.js';

export const openDialog = name => { if(ui.dialog !== 'settings') ui.dialog = name; };
export const closeDialog = () => { ui.returnToPour = false; ui.returnToAi = false; ui.dialog = null; };
