/* Sending a link to the family's thread. Only the link: everything worth saying is on the card Messenger makes of it. */
import { message } from '../components/message.js';
import { shareLink } from '../logic.js';
import { isDemo, session } from './session.js';

const isBeta = () => /\/beta\/[^/]*$/.test(location.pathname);
const linkTo = (id) => shareLink(window.DSS_CONFIG.relay, isBeta(), session.code, id);

/* The phone's own share menu, or a copied link where there is none. */
function send(what) {
  if (isDemo) return message('Man kan først dele i den rigtige udgave.');
  if (navigator.share) return navigator.share(what).catch(() => {});
  return navigator.clipboard.writeText(what.url).then(
    () => message('Linket er kopieret.'),
    () => prompt('Kopiér linket:', what.url),
  );
}

export const invite = () => send({ title: 'Den skal ses', url: linkTo() });
export const tellAbout = (title) => send({ title: title.title, url: linkTo(title.id) });
