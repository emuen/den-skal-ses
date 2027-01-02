/* The buttons. See design/system/components/Button. */
import { h } from '../element.js';

const buttonLooking = (look) => (text, props) =>
  h('button', { ...props, className: props.className ? look + ' ' + props.className : look }, text);

export const mainButton = buttonLooking('main');
export const ordinaryButton = buttonLooking('answer');
export const quietButton = buttonLooking('quiet');
